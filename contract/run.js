#!/usr/bin/env node
'use strict';

/*
 * Zero-dependency Gherkin runner for the Day Board Contract.
 *
 * The feature files are the single shared Contract for every implementation.
 * An implementation appears in implementations.json and is run either through:
 *   - a capability adapter module (Node bridge) that the runner executes directly, or
 *   - a conformance report JSON produced by a native test runner (for example Swift/XCUITest).
 *
 * Every implementation runs the same scenarios. Coverage is published per obligation and
 * per implementation, plus cross-implementation mismatches — passing on the mockup never
 * counts as passing on iOS.
 *
 * Usage:
 *   node contract/run.js
 *   node contract/run.js --impl mockup-engine
 *   node contract/run.js --write-coverage
 */

const fs = require('node:fs');
const path = require('node:path');
const registerSteps = require('./steps.js');

const ROOT = path.resolve(__dirname, '..');
const FEATURES_DIR = path.join(__dirname, 'features');
const CONTRACT_PATH = path.join(ROOT, 'CONTRACT.md');
const COVERAGE_PATH = path.join(ROOT, 'CONTRACT_COVERAGE.md');
const MANIFEST_PATH = path.join(__dirname, 'implementations.json');

function parseFeatureFile(filePath) {
  const rel = path.relative(ROOT, filePath).split(path.sep).join('/');
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  const scenarios = [];
  let feature = null;
  let pendingTags = [];
  let current = null;

  lines.forEach((rawLine, index) => {
    const lineNo = index + 1;
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) return;

    if (line.startsWith('@')) {
      pendingTags = line.split(/\s+/).filter(Boolean).map((t) => t.replace(/^@/, ''));
      return;
    }

    const featureMatch = /^Feature:\s*(.+)$/.exec(line);
    if (featureMatch) {
      feature = featureMatch[1].trim();
      pendingTags = [];
      return;
    }

    const scenarioMatch = /^(Scenario|Example):\s*(.+)$/.exec(line);
    if (scenarioMatch) {
      if (!feature) throw new Error(`${rel}:${lineNo}: Scenario before Feature`);
      current = {
        feature,
        name: scenarioMatch[2].trim(),
        file: rel,
        line: lineNo,
        tags: pendingTags,
        steps: [],
      };
      pendingTags = [];
      scenarios.push(current);
      return;
    }

    const stepMatch = /^(Given|When|Then|And|But|\*)\s+(.+)$/.exec(line);
    if (stepMatch) {
      if (!current) throw new Error(`${rel}:${lineNo}: Step before Scenario`);
      current.steps.push({ keyword: stepMatch[1], text: stepMatch[2].trim(), line: lineNo });
      return;
    }

    throw new Error(`${rel}:${lineNo}: Unsupported Gherkin line: ${line}`);
  });

  return scenarios;
}

function parseContractObligations() {
  const lines = fs.readFileSync(CONTRACT_PATH, 'utf8').split(/\r?\n/);
  const obligations = new Map();
  let section = 'Contract';

  for (const line of lines) {
    const heading = /^##\s+(.+)$/.exec(line.trim());
    if (heading) {
      section = heading[1].replace(/\s+#+$/, '').trim();
      continue;
    }
    const row = /^\|\s*([A-Z][A-Z0-9]*-\d+)\s*\|(.*)\|\s*$/.exec(line.trim());
    if (!row) continue;
    const id = row[1];
    const text = row[2].trim().replace(/\*\*/g, '');
    if (obligations.has(id)) throw new Error(`Duplicate obligation ID in CONTRACT.md: ${id}`);
    obligations.set(id, { id, section, text });
  }
  if (obligations.size === 0) throw new Error('No obligation IDs found in CONTRACT.md');
  return obligations;
}

function loadManifest() {
  const raw = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const entries = raw.implementations;
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error('contract/implementations.json must contain a non-empty implementations array');
  }
  const seen = new Set();
  const knownFeatures = new Set(
    fs.readdirSync(FEATURES_DIR).filter((name) => name.endsWith('.feature'))
  );
  for (const entry of entries) {
    if (!entry.id) throw new Error('Implementation entry is missing id');
    if (seen.has(entry.id)) throw new Error(`Duplicate implementation id: ${entry.id}`);
    seen.add(entry.id);
    if (!entry.adapter && !entry.report) {
      throw new Error(`Implementation "${entry.id}" needs an adapter or report path`);
    }
    if (entry.adapter && entry.report) {
      throw new Error(`Implementation "${entry.id}" must not set both adapter and report`);
    }
    if (entry.features != null) {
      if (!Array.isArray(entry.features) || entry.features.length === 0) {
        throw new Error(`Implementation "${entry.id}" features must be a non-empty array of feature file names`);
      }
      for (const name of entry.features) {
        if (!knownFeatures.has(name)) {
          throw new Error(`Implementation "${entry.id}" references unknown feature file "${name}"`);
        }
      }
    }
  }
  return entries;
}

function scenariosForImplementation(entry, scenarios) {
  if (!entry.features) return scenarios;
  const allowed = new Set(entry.features);
  return scenarios.filter((s) => allowed.has(path.basename(s.file)));
}

function loadStepDefinitions() {
  const definitions = [];
  registerSteps((pattern, fn) => {
    if (!(pattern instanceof RegExp)) throw new Error('Step pattern must be a RegExp');
    definitions.push({ pattern, fn });
  });
  return definitions;
}

function matchesFor(definitions, text) {
  const matches = [];
  for (const def of definitions) {
    const m = def.pattern.exec(text);
    if (m && m[0] === text) matches.push({ def, captures: m.slice(1) });
  }
  return matches;
}

async function runScenario(scenario, definitions, adapter) {
  const world = { adapter, lastResult: null };
  for (const step of scenario.steps) {
    const matches = matchesFor(definitions, step.text);
    if (matches.length === 0) {
      return { ok: false, failure: `Undefined step at ${scenario.file}:${step.line}: ${step.keyword} ${step.text}` };
    }
    if (matches.length > 1) {
      return { ok: false, failure: `Ambiguous step at ${scenario.file}:${step.line}: ${step.text}` };
    }
    try {
      await matches[0].def.fn(world, ...matches[0].captures);
    } catch (err) {
      return {
        ok: false,
        failure: `${scenario.file}:${step.line}: ${step.keyword} ${step.text}\n    ${err && err.message ? err.message : String(err)}`,
      };
    }
  }
  return { ok: true };
}

function loadAdapterClass(entry) {
  const adapterPath = path.resolve(__dirname, entry.adapter);
  const mod = require(adapterPath);
  const exportName = entry.export;
  const Ctor = exportName ? mod[exportName] : (mod.default || mod);
  if (typeof Ctor !== 'function') {
    throw new Error(`Implementation "${entry.id}": adapter ${entry.adapter} does not export a constructor${exportName ? ` named "${exportName}"` : ''}`);
  }
  return Ctor;
}

function loadExternalReport(entry, scenarios) {
  const reportPath = path.resolve(__dirname, entry.report);
  if (!fs.existsSync(reportPath)) {
    throw new Error(`Implementation "${entry.id}": report not found at ${entry.report}`);
  }
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  if (report.implementation && report.implementation !== entry.id) {
    throw new Error(`Implementation "${entry.id}": report says implementation "${report.implementation}"`);
  }
  if (!Array.isArray(report.scenarios)) {
    throw new Error(`Implementation "${entry.id}": report must contain a scenarios array`);
  }

  const byFile = new Map(scenarios.map((s) => [`${s.file}::${s.name}`, s]));
  const byFeature = new Map(scenarios.map((s) => [`${s.feature}::${s.name}`, s]));
  const results = new Map();
  const seen = new Set();

  for (const item of report.scenarios) {
    let scenario;
    if (item.file && item.name) {
      const file = String(item.file).replace(/^\.\//, '').split(path.sep).join('/');
      scenario = byFile.get(`${file}::${item.name}`);
    } else if (item.feature && item.name) {
      scenario = byFeature.get(`${item.feature}::${item.name}`);
    }
    if (!scenario) {
      throw new Error(`Implementation "${entry.id}": report references unknown scenario ${JSON.stringify(item.file || item.feature)} :: ${JSON.stringify(item.name)}`);
    }
    if (seen.has(scenario)) {
      throw new Error(`Implementation "${entry.id}": duplicate report result for "${scenario.name}"`);
    }
    seen.add(scenario);
    const ok = item.status === 'passed' || item.status === 'pass' || item.status === true;
    results.set(scenario, {
      ok,
      failure: ok ? null : `Reported status: ${JSON.stringify(item.status)}`,
    });
  }

  const missing = scenarios.filter((s) => !seen.has(s));
  if (missing.length > 0) {
    throw new Error(`Implementation "${entry.id}": report is missing ${missing.length} scenario(s), e.g. "${missing[0].name}". Reports must cover every shared scenario.`);
  }
  return results;
}

async function runImplementation(entry, scenarios, definitions) {
  const results = new Map();
  if (entry.adapter) {
    const Ctor = loadAdapterClass(entry);
    try {
      if (typeof Ctor.beforeAll === 'function') await Ctor.beforeAll();
      for (const scenario of scenarios) {
        const adapter = new Ctor();
        try {
          if (typeof adapter.init === 'function') await adapter.init();
          results.set(scenario, await runScenario(scenario, definitions, adapter));
        } catch (err) {
          results.set(scenario, {
            ok: false,
            failure: `${scenario.file}:${scenario.line}: adapter lifecycle error\n    ${err && err.message ? err.message : String(err)}`,
          });
        } finally {
          if (typeof adapter.dispose === 'function') {
            try { await adapter.dispose(); } catch (_) { /* best-effort cleanup */ }
          }
        }
      }
    } finally {
      if (typeof Ctor.shutdown === 'function') {
        await Ctor.shutdown();
      }
    }
  } else {
    const reportResults = loadExternalReport(entry, scenarios);
    for (const scenario of scenarios) results.set(scenario, reportResults.get(scenario));
  }
  return results;
}

function computeImplementationSummary(entry, obligations, scenarios, results) {
  const passed = scenarios.filter((s) => results.get(s).ok).length;
  const failed = scenarios.length - passed;
  const statuses = new Map();
  let passing = 0;
  let failing = 0;
  let declared = 0;
  let failingList = [];
  let passingList = [];

  for (const id of obligations.keys()) {
    const tagged = scenarios.filter((s) => s.tags.includes(id));
    if (tagged.length === 0) {
      statuses.set(id, 'DECLARED');
      declared += 1;
    } else if (tagged.some((s) => !results.get(s).ok)) {
      statuses.set(id, 'FAIL');
      failing += 1;
      failingList.push(id);
    } else {
      statuses.set(id, 'PASS');
      passing += 1;
      passingList.push(id);
    }
  }

  return {
    entry,
    results,
    scenariosTotal: scenarios.length,
    passed,
    failed,
    met: failed === 0,
    statuses,
    passing,
    failing,
    declared,
    passingList,
    failingList,
  };
}

function statusCell(status) {
  if (status === 'PASS') return '✓ Pass';
  if (status === 'FAIL') return '✗ Fail';
  return 'Declared';
}

function renderCoverage(obligations, scenarios, summaries, sharedCoverage) {
  const lines = [];
  lines.push('# Contract Coverage');
  lines.push('');
  lines.push('<!-- Generated by `node contract/run.js --write-coverage`. Do not edit by hand. -->');
  lines.push('');
  lines.push(`- **Shared executable suite:** ${scenarios.length} scenarios; ${sharedCoverage.executableCount} of ${obligations.size} obligations have executable proof (${Math.round((sharedCoverage.executableCount / obligations.size) * 100)}%); ${sharedCoverage.declaredCount} declared only`);
  lines.push(`- **Implementations tracked:** ${summaries.length} (${summaries.map((s) => s.entry.id).join(', ')})`);
  lines.push('');
  lines.push('`contract/features/*.feature` is the shared executable Contract suite. Each implementation runs the feature files declared in its `implementations.json` scope (default: all files), because some scenarios need engine fixtures that are not reachable through the browser UI and some need browser DOM/gesture driving that the pure-engine adapter does not have. Coverage is not transferred between implementations: an obligation earns **Pass** for an implementation only when all in-scope scenarios tagged with it pass for that implementation. **Declared** means no in-scope scenario proves that obligation for that implementation (it may still be proven in the engine column, or await a UI/device harness).');
  lines.push('');
  lines.push('## Implementation summary');
  lines.push('');
  lines.push('| Implementation | Role | Platform | Scope | Scenarios | Contract status | Verified obligations | Failing | Declared |');
  lines.push('|---|---|---|---|---|---|---|---|---|');
  for (const summary of summaries) {
    const e = summary.entry;
    const status = summary.met ? 'MET for executable obligations' : 'NOT MET';
    lines.push(`| ${e.id} | ${e.role || '—'} | ${e.platform || '—'} | ${e.scope || '—'} | ${summary.passed}/${summary.scenariosTotal} passing | ${status} | ${summary.passing}/${obligations.size} (${Math.round((summary.passing / obligations.size) * 100)}%) | ${summary.failing} | ${summary.declared} |`);
  }
  lines.push('');

  if (summaries.length > 1) {
    const mismatchIds = [];
    for (const id of obligations.keys()) {
      const statuses = summaries.map((s) => s.statuses.get(id));
      if (new Set(statuses).size > 1) mismatchIds.push(id);
    }
    const passingOnAll = [...obligations.keys()].filter((id) => summaries.every((s) => s.statuses.get(id) === 'PASS')).length;
    lines.push('## Cross-implementation status');
    lines.push('');
    lines.push(`- **Obligations passing on every implementation:** ${passingOnAll}`);
    lines.push(`- **Obligations with differing status across implementations:** ${mismatchIds.length}`);
    if (mismatchIds.length) {
      lines.push('');
      lines.push('| ID | ' + summaries.map((s) => s.entry.id).join(' | ') + ' |');
      lines.push('|---|' + summaries.map(() => '---').join('|') + '|');
      for (const id of mismatchIds) {
        lines.push(`| ${id} | ${summaries.map((s) => statusCell(s.statuses.get(id))).join(' | ')} |`);
      }
    }
    lines.push('');
  }

  lines.push('## Obligation matrix');
  lines.push('');
  lines.push('Status shown is per implementation: `✓ Pass` = all in-scope scenarios tagged with that obligation pass on that implementation; `✗ Fail` = at least one fails; `Declared` = no in-scope executable scenario for that implementation yet.');
  lines.push('');

  const sections = new Map();
  for (const ob of obligations.values()) {
    if (!sections.has(ob.section)) sections.set(ob.section, []);
    sections.get(ob.section).push(ob);
  }

  for (const [section, obs] of sections) {
    lines.push(`### ${section}`);
    lines.push('');
    lines.push('| ID | Scenario proof | ' + summaries.map((s) => s.entry.id).join(' | ') + ' |');
    lines.push('|---|---|' + summaries.map(() => '---').join('|') + '|');
    for (const ob of obs) {
      const tagged = scenarios.filter((s) => s.tags.includes(ob.id));
      const proof = tagged.length ? `${tagged.length} scenario${tagged.length === 1 ? '' : 's'}` : '—';
      const cells = summaries.map((summary) => statusCell(summary.statuses.get(ob.id)));
      lines.push(`| ${ob.id} | ${proof} | ${cells.join(' | ')} |`);
    }
    lines.push('');
  }

  lines.push('## Implementation scope, notes, and limitations');
  lines.push('');
  for (const summary of summaries) {
    const e = summary.entry;
    const featureList = e.features ? e.features.join(', ') : 'all feature files';
    lines.push(`### ${e.id}`);
    lines.push('');
    lines.push(`- **Feature scope:** ${featureList}`);
    if (e.label) lines.push(`- **Label:** ${e.label}`);
    if (Array.isArray(e.notes) && e.notes.length) {
      for (const note of e.notes) lines.push(`- ${note}`);
    } else if (typeof e.notes === 'string' && e.notes.trim()) {
      lines.push(`- ${e.notes.trim()}`);
    } else {
      lines.push('- No additional scope notes.');
    }
    lines.push('');
  }
  return lines.join('\n');
}

async function main() {
  const args = process.argv.slice(2);
  const writeCoverage = args.includes('--write-coverage');
  const implIndex = args.indexOf('--impl');
  const requestedIds = implIndex !== -1 ? (args[implIndex + 1] || '').split(',').map((s) => s.trim()).filter(Boolean) : null;
  if (implIndex !== -1 && (!requestedIds || requestedIds.length === 0)) {
    throw new Error('--impl needs an implementation id');
  }

  const obligations = parseContractObligations();
  const definitions = loadStepDefinitions();
  const manifest = loadManifest();
  const selected = requestedIds
    ? manifest.filter((entry) => requestedIds.includes(entry.id))
    : manifest;
  if (requestedIds && selected.length !== requestedIds.length) {
    const known = new Set(manifest.map((e) => e.id));
    const bad = requestedIds.filter((id) => !known.has(id));
    throw new Error(`Unknown implementation id(s): ${bad.join(', ')}. Known: ${[...known].join(', ')}`);
  }

  const featureFiles = fs.readdirSync(FEATURES_DIR)
    .filter((name) => name.endsWith('.feature'))
    .sort()
    .map((name) => path.join(FEATURES_DIR, name));

  if (featureFiles.length === 0) throw new Error('No .feature files found in contract/features');
  const scenarios = featureFiles.flatMap(parseFeatureFile).filter((s) => s.steps.length > 0);
  if (scenarios.length === 0) throw new Error('No scenarios found in contract/features');

  const unknownTags = [];
  for (const scenario of scenarios) {
    for (const tag of scenario.tags) {
      if (!obligations.has(tag)) {
        unknownTags.push(`${scenario.file}:${scenario.line}: @${tag} is not an obligation ID in CONTRACT.md`);
      }
    }
  }
  if (unknownTags.length) {
    console.log('Unknown obligation tags:');
    for (const problem of unknownTags) console.log(`  - ${problem}`);
    process.exitCode = 1;
    return;
  }

  const summaries = [];
  for (const entry of selected) {
    const scopedScenarios = scenariosForImplementation(entry, scenarios);
    if (scopedScenarios.length === 0) {
      throw new Error(`Implementation "${entry.id}" has no scenarios in its feature scope`);
    }
    console.log(`\nImplementation: ${entry.id} — ${entry.label || entry.id}${entry.adapter ? '' : ` (report: ${entry.report})`} [${scopedScenarios.length} in-scope scenarios]`);
    const results = await runImplementation(entry, scopedScenarios, definitions);
    let passed = 0;
    for (const scenario of scopedScenarios) {
      const result = results.get(scenario);
      if (result.ok) {
        passed += 1;
        console.log(`  ✓ ${scenario.feature} :: ${scenario.name}`);
      } else {
        console.log(`  ✗ ${scenario.feature} :: ${scenario.name}`);
        console.log(`    ${result.failure}`);
      }
    }
    const summary = computeImplementationSummary(entry, obligations, scopedScenarios, results);
    summaries.push(summary);
    console.log(`  ${passed}/${scopedScenarios.length} scenarios passed; Contract status: ${summary.met ? 'MET for executable obligations' : 'NOT MET'}`);
  }

  const executableCount = [...obligations.keys()].filter((id) => scenarios.some((s) => s.tags.includes(id))).length;
  const declaredCount = obligations.size - executableCount;
  console.log('\nShared executable suite:');
  console.log(`  ${scenarios.length} scenarios; ${executableCount}/${obligations.size} obligations have executable proof (${Math.round((executableCount / obligations.size) * 100)}%); ${declaredCount} declared only`);
  for (const summary of summaries) {
    console.log(`  ${summary.entry.id}: ${summary.passing}/${obligations.size} obligations verified (${Math.round((summary.passing / obligations.size) * 100)}%); ${summary.failing} failing; ${summary.declared} declared`);
  }

  if (writeCoverage) {
    const report = renderCoverage(obligations, scenarios, summaries, { executableCount, declaredCount });
    fs.writeFileSync(COVERAGE_PATH, report);
    console.log(`Wrote ${path.relative(ROOT, COVERAGE_PATH)}`);
  }

  if (summaries.some((s) => !s.met)) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err && err.stack ? err.stack : String(err));
  process.exitCode = 1;
});
