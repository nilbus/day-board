'use strict';

/*
 * Zero-dependency headless Chrome + CDP helper for browser-driven Contract tests.
 *
 * Uses Node's built-in http/WebSocket/fetch (Node 22+). Serves the repository
 * over a loopback HTTP server (so clipboard etc. have a secure-ish localhost
 * origin) and launches an isolated headless Chrome profile.
 *
 * Cleanup: BrowserSession.close() kills Chrome, removes the temp profile, and
 * closes the static server. Sync exit handlers are registered as a fallback so
 * an abrupt exit does not leave a browser behind.
 */

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const REPO_ROOT = path.resolve(__dirname, '..', '..');

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/snap/bin/chromium',
].filter(Boolean);

function findChrome() {
  for (const candidate of CHROME_CANDIDATES) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error(
    'No Chrome/Chromium binary found. Set CHROME_PATH or install Google Chrome.'
  );
}

function contentTypeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
  };
  return types[ext] || 'application/octet-stream';
}

class StaticServer {
  constructor(root = REPO_ROOT) {
    this.root = root;
    this.server = null;
    this.port = null;
  }

  async start() {
    this.server = http.createServer((req, res) => {
      try {
        const reqUrl = new URL(req.url, 'http://127.0.0.1');
        let pathname = decodeURIComponent(reqUrl.pathname);
        if (pathname === '/') pathname = '/index.html';
        const filePath = path.resolve(this.root, '.' + pathname);
        if (!filePath.startsWith(this.root + path.sep) && filePath !== this.root) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        fs.readFile(filePath, (err, data) => {
          if (err) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('Not found');
            return;
          }
          res.writeHead(200, {
            'Content-Type': contentTypeFor(filePath),
            'Cache-Control': 'no-store',
          });
          res.end(data);
        });
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'text/plain' });
        res.end('Bad request');
      }
    });
    await new Promise((resolve, reject) => {
      this.server.once('error', reject);
      this.server.listen(0, '127.0.0.1', resolve);
    });
    this.port = this.server.address().port;
    return this;
  }

  get origin() {
    return `http://127.0.0.1:${this.port}`;
  }

  async stop() {
    if (!this.server) return;
    const server = this.server;
    this.server = null;
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(() => resolve()));
  }
}

class CDPConnection {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.eventHandlers = new Map();
    this.closed = false;
  }

  async connect() {
    if (typeof WebSocket === 'undefined') {
      throw new Error('Node built-in WebSocket is unavailable (requires Node 22+).');
    }
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      const timer = setTimeout(() => reject(new Error(`Timed out connecting to CDP ${this.wsUrl}`)), 10000);
      ws.addEventListener('open', () => {
        clearTimeout(timer);
        resolve();
      });
      ws.addEventListener('error', (ev) => {
        clearTimeout(timer);
        reject(new Error(`CDP WebSocket error: ${ev.message || 'connection failed'}`));
      });
      ws.addEventListener('message', (ev) => {
        this._onMessage(typeof ev.data === 'string' ? ev.data : String(ev.data));
      });
      ws.addEventListener('close', () => {
        this.closed = true;
        for (const { reject: rejectPending } of this.pending.values()) {
          rejectPending(new Error('CDP connection closed'));
        }
        this.pending.clear();
      });
    });
    return this;
  }

  _onMessage(raw) {
    let msg;
    try { msg = JSON.parse(raw); } catch (_) { return; }
    if (msg.id != null) {
      const entry = this.pending.get(msg.id);
      if (!entry) return;
      this.pending.delete(msg.id);
      if (msg.error) entry.reject(new Error(`${entry.method}: ${msg.error.message || JSON.stringify(msg.error)}`));
      else entry.resolve(msg.result);
      return;
    }
    if (msg.method) {
      const handlers = this.eventHandlers.get(msg.method) || [];
      for (const fn of handlers) {
        try { fn(msg.params || {}); } catch (_) { /* ignore handler errors */ }
      }
    }
  }

  send(method, params = {}) {
    if (!this.ws || this.ws.readyState !== 1) {
      return Promise.reject(new Error(`CDP not connected for ${method}`));
    }
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      try {
        this.ws.send(JSON.stringify({ id, method, params }));
      } catch (err) {
        this.pending.delete(id);
        reject(err);
      }
    });
  }

  on(method, handler) {
    if (!this.eventHandlers.has(method)) this.eventHandlers.set(method, []);
    this.eventHandlers.get(method).push(handler);
    return () => {
      const arr = this.eventHandlers.get(method) || [];
      const i = arr.indexOf(handler);
      if (i !== -1) arr.splice(i, 1);
    };
  }

  waitForEvent(method, timeoutMs = 10000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        off();
        reject(new Error(`Timed out waiting for CDP event ${method}`));
      }, timeoutMs);
      const off = this.on(method, (params) => {
        clearTimeout(timer);
        off();
        resolve(params);
      });
    });
  }

  close() {
    try {
      if (this.ws) this.ws.close();
    } catch (_) { /* ignore */ }
    this.ws = null;
  }
}

class Page {
  constructor(connection, targetId) {
    this.cdp = connection;
    this.targetId = targetId;
    this._mouseButtons = 0;
  }

  async init() {
    await this.send('Page.enable');
    await this.send('Runtime.enable');
    await this.send('DOM.enable');
    return this;
  }

  send(method, params) {
    return this.cdp.send(method, params);
  }

  async navigate(url) {
    const loaded = this.cdp.waitForEvent('Page.loadEventFired', 15000);
    await this.send('Page.navigate', { url });
    await loaded;
    await this.waitFor('document.readyState === "complete"', { timeout: 5000 });
  }

  async evaluate(expression, { awaitPromise = true, returnByValue = true, userGesture = true } = {}) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise,
      returnByValue,
      userGesture,
    });
    if (res.exceptionDetails) {
      const desc = res.exceptionDetails.exception && res.exceptionDetails.exception.description
        ? res.exceptionDetails.exception.description
        : JSON.stringify(res.exceptionDetails);
      throw new Error(`Page evaluate failed: ${desc}\nExpression: ${expression.slice(0, 300)}`);
    }
    return res.result ? res.result.value : undefined;
  }

  async waitFor(predicateExpression, { timeout = 5000, interval = 40, label = null } = {}) {
    const start = Date.now();
    let lastValue;
    for (;;) {
      lastValue = await this.evaluate(`Boolean(${predicateExpression})`);
      if (lastValue) return true;
      if (Date.now() - start > timeout) {
        throw new Error(`Timed out waiting for ${label || predicateExpression}`);
      }
      await sleep(interval);
    }
  }

  /** Scroll element into view inside its scroll container and return its client rect. */
  async rectFor(selectorOrExpression, { scroll = true } = {}) {
    const findExpr = selectorOrExpression.startsWith('(') || selectorOrExpression.includes('document.')
      ? selectorOrExpression
      : `document.querySelector(${JSON.stringify(selectorOrExpression)})`;
    const result = await this.evaluate(`(() => {
      const el = ${findExpr};
      if (!el) return { error: 'not found' };
      if (${scroll ? 'true' : 'false'}) {
        try { el.scrollIntoView({ block: 'center', inline: 'center' }); } catch (_) {}
      }
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const topEl = document.elementFromPoint(cx, cy);
      return {
        x: r.left, y: r.top, width: r.width, height: r.height, cx, cy,
        visible: r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth,
        hitSelf: !!topEl && (el === topEl || el.contains(topEl) || topEl.contains(el)),
        hitTag: topEl ? (topEl.tagName + (topEl.id ? '#' + topEl.id : '') + '.' + String(topEl.className || '').split(/\\s+/).join('.')) : null,
      };
    })()`);
    if (!result || result.error) throw new Error(`Element not found for ${selectorOrExpression}`);
    return result;
  }

  async mouseMove(x, y, { buttons = this._mouseButtons } = {}) {
    await this.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x,
      y,
      button: buttons ? 'left' : 'none',
      buttons,
      pointerType: 'mouse',
    });
  }

  async mouseDown(x, y, { button = 'left', clickCount = 1 } = {}) {
    this._mouseButtons = button === 'left' ? 1 : button === 'right' ? 2 : 0;
    await this.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x,
      y,
      button,
      buttons: this._mouseButtons,
      clickCount,
      pointerType: 'mouse',
    });
  }

  async mouseUp(x, y, { button = 'left', clickCount = 1 } = {}) {
    const buttons = this._mouseButtons;
    this._mouseButtons = 0;
    await this.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x,
      y,
      button,
      buttons,
      clickCount,
      pointerType: 'mouse',
    });
  }

  async clickAt(x, y) {
    await this.mouseMove(x, y);
    await this.mouseDown(x, y);
    await this.mouseUp(x, y);
  }

  async click(selectorOrExpression, opts = {}) {
    const rect = await this.rectFor(selectorOrExpression, { scroll: opts.scroll !== false });
    if (!rect.visible) {
      throw new Error(`Element not visible for click: ${selectorOrExpression} ${JSON.stringify(rect)}`);
    }
    if (opts.requireHit !== false && !rect.hitSelf) {
      throw new Error(`Element is covered before click: ${selectorOrExpression}; at center is ${rect.hitTag}`);
    }
    await sleep(opts.settle != null ? opts.settle : 30);
    await this.clickAt(rect.cx, rect.cy);
    return rect;
  }

  /** Click an element found by JavaScript expression (selector or function returning element). */
  async clickExpr(elementExpr, opts = {}) {
    return this.click(elementExpr, opts);
  }

  async wheel(x, y, deltaY) {
    await this.send('Input.dispatchMouseEvent', {
      type: 'mouseWheel',
      x,
      y,
      deltaX: 0,
      deltaY,
    });
  }

  async setTouchEmulation(enabled) {
    const params = { enabled };
    if (enabled) params.maxTouchPoints = 1;
    await this.send('Emulation.setTouchEmulationEnabled', params);
  }

  async touchStart(x, y) {
    await this.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }],
    });
  }

  async touchMove(x, y) {
    await this.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }],
    });
  }

  async touchEnd() {
    await this.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  async typeInto(selector, text) {
    const rect = await this.rectFor(selector);
    if (!rect.visible) throw new Error(`Input not visible: ${selector}`);
    await sleep(20);
    await this.clickAt(rect.cx, rect.cy);
    await this.evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) throw new Error('input not found');
      el.focus();
      if (typeof el.select === 'function') el.select();
    })()`);
    await this.send('Input.insertText', { text });
    await sleep(30);
  }

  async setViewport(width, height, { deviceScaleFactor = 1, mobile = false } = {}) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor,
      mobile,
    });
    await sleep(80);
  }

  async close() {
    try {
      await Promise.race([
        this.send('Page.close'),
        sleep(500),
      ]);
    } catch (_) { /* target may already be closed */ }
    this.cdp.close();
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForFile(filePath, timeoutMs = 12000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (fs.existsSync(filePath)) return fs.readFileSync(filePath, 'utf8');
    await sleep(50);
  }
  throw new Error(`Timed out waiting for ${filePath}`);
}

class BrowserSession {
  constructor() {
    this.server = new StaticServer();
    this.chrome = null;
    this.userDataDir = null;
    this.browserCdp = null;
    this.port = null;
    this.closed = false;
    this._exitHandler = null;
  }

  async start() {
    if (this.chrome) return this;
    await this.server.start();
    const chromePath = findChrome();
    this.userDataDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'dayboard-contract-chrome-'));
    const args = [
      '--headless=new',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-networking',
      '--disable-component-update',
      '--disable-default-apps',
      '--disable-extensions',
      '--disable-sync',
      '--disable-translate',
      '--metrics-recording-only',
      '--mute-audio',
      '--autoplay-policy=no-user-gesture-required',
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      '--window-size=1440,1000',
      '--remote-debugging-port=0',
      `--user-data-dir=${this.userDataDir}`,
      'about:blank',
    ];
    this.chrome = spawn(chromePath, args, {
      stdio: ['ignore', 'ignore', 'pipe'],
      detached: false,
    });
    let stderr = '';
    this.chrome.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    this.chrome.on('exit', () => { /* handled by close() */ });

    const portFile = path.join(this.userDataDir, 'DevToolsActivePort');
    let portText;
    try {
      portText = await waitForFile(portFile, 15000);
    } catch (err) {
      try { this.chrome.kill('SIGKILL'); } catch (_) { /* ignore */ }
      throw new Error(`Chrome failed to start: ${err.message}\n${stderr.slice(-2000)}`);
    }
    const lines = portText.split(/\r?\n/).filter(Boolean);
    this.port = Number(lines[0]);
    if (!this.port) throw new Error(`Could not parse DevToolsActivePort: ${portText}`);
    const wsPath = lines[1] || '';
    this.browserCdp = new CDPConnection(`ws://127.0.0.1:${this.port}${wsPath}`);
    await this.browserCdp.connect();

    this._exitHandler = () => {
      try { if (this.chrome) this.chrome.kill('SIGKILL'); } catch (_) { /* ignore */ }
    };
    process.once('exit', this._exitHandler);
    return this;
  }

  get url() {
    return `${this.server.origin}/index.html`;
  }

  async newPage({ width = 1440, height = 1000 } = {}) {
    if (!this.chrome) await this.start();
    const res = await fetch(`http://127.0.0.1:${this.port}/json/new?about:blank`, { method: 'PUT' });
    if (!res.ok) throw new Error(`Could not create Chrome target: HTTP ${res.status}`);
    const target = await res.json();
    const pageCdp = new CDPConnection(target.webSocketDebuggerUrl);
    await pageCdp.connect();
    const page = new Page(pageCdp, target.id);
    await page.init();
    await page.setViewport(width, height);
    return page;
  }

  async grantClipboard() {
    if (!this.browserCdp) await this.start();
    await this.browserCdp.send('Browser.grantPermissions', {
      origin: this.server.origin,
      permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'],
    });
  }

  async resetClipboardPermissions() {
    if (!this.browserCdp) return;
    await this.browserCdp.send('Browser.resetPermissions');
  }

  async close() {
    if (this.closed) return;
    this.closed = true;
    if (this._exitHandler) {
      process.removeListener('exit', this._exitHandler);
      this._exitHandler = null;
    }
    try { if (this.browserCdp) this.browserCdp.close(); } catch (_) { /* ignore */ }
    if (this.chrome) {
      const proc = this.chrome;
      this.chrome = null;
      try { proc.kill('SIGTERM'); } catch (_) { /* ignore */ }
      await new Promise((resolve) => {
        if (proc.exitCode != null) { resolve(); return; }
        const timer = setTimeout(() => {
          try { proc.kill('SIGKILL'); } catch (_) { /* ignore */ }
          resolve();
        }, 1500);
        proc.once('exit', () => { clearTimeout(timer); resolve(); });
      });
    }
    if (this.userDataDir) {
      const dir = this.userDataDir;
      this.userDataDir = null;
      try { await fsp.rm(dir, { recursive: true, force: true }); } catch (_) { /* ignore */ }
    }
    await this.server.stop();
  }
}

module.exports = {
  BrowserSession,
  StaticServer,
  Page,
  sleep,
  findChrome,
  REPO_ROOT,
};
