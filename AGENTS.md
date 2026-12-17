# Day Board — Agent Working Agreement

Every agent working in this repository follows these rules. They make the Contract in
[`CONTRACT.md`](CONTRACT.md) the default guardrail, even without external CI.

## Contract first

1. **Read before editing behavior:** read `CONTRACT.md`, `contract/README.md`, and the relevant
   `contract/features/*.feature` scenarios before changing app, engine, or mock behavior.
2. **Map work to obligations.** Every behavior change belongs to one or more obligation IDs in
   `CONTRACT.md` (for example `FLOW-6`, `CHECK-3`, `CHORE-4`). If no scenario proves the behavior,
   add or extend a Gherkin scenario tagged with the existing obligation ID(s) **before** implementing it.
3. **Never weaken the Contract to make code pass.** Do not delete/edit obligations or existing
   scenario steps/tags/assertions to match what the code currently does. Do not change expected
   values just to get green.
4. **Changes to the Contract or existing scenarios must be directed by a human.**
   - A human request or direction is sufficient approval; the human does not need to review the exact
     diff line by line. Summarize what changed after implementing.
   - Implement the human-directed Contract/scenario change (prefer its own commit, separate from
     implementation).
   - Every commit that touches `CONTRACT.md` or modifies/removes an existing scenario must carry
     the trailer:

     ```text
     Contract-Approved-By: <human name> — "<quoted request or direction>"
     ```

     Quote or accurately paraphrase the human's direction; never invent one. The `commit-msg` hook
     verifies the trailer is present.
   - New scenarios for existing obligations may be added without new obligation text; new or changed
     requirement wording needs a human-directed change.
5. **Rule 28 for live bugs:** when a bug is found in live code, add the missing obligation/scenario
   first (with human-directed Contract wording), make it fail, then fix the code.
6. **The mock gains no features to satisfy tests.** Tests must observe real behavior. Do not modify
   the mock app to add test-only features or fake coverage; report unfulfilled/declared capabilities
   honestly.

## Verification gates

- **Fast gate (every commit — run automatically by `.githooks/pre-commit`):**
  `bin/contract-check --fast`

  Runs the engine unit tests plus fast contract implementations (manifest entries not marked
  `"tier": "full"`). Keep this gate fast (seconds): engine-level checks only, no browser/UI/device
  automation.

- **Full gate (before push, handoff, or merge — run by `.githooks/pre-push` and required before saying done):**
  `bin/contract-check --full`

  Runs all contract implementations (including full browser/UI tiers), updates
  `CONTRACT_COVERAGE.md`, and verifies coverage is current. Add `--require-committed-coverage`
  (used by the hook) to fail if the generated coverage report is not committed.

- **Do not use `--no-verify`.** If a hook fails, fix the cause (or record the human direction in the
  approval trailer for a legitimate Contract change).
- Install/update hooks once per clone with `bin/install-hooks`.

## Manifest tiers (for implementation speed)

`contract/implementations.json` may set `"tier": "full"` on slow implementations (browser UI,
XCUITest, device automation). Fast engines (for example the JS scheduling engine or a pure Swift
package engine tested with `swift test`) use the default fast tier or explicitly `"tier": "fast"`.
Slow tiers must still run in `--full` and before handoff.

## Definition of done / handoff

Before claiming completion, report:

- tests/commands run (fast + full as applicable),
- Contract status per implementation (MET/NOT MET for executable obligations),
- verified coverage / failing / declared obligations,
- any manual/device verification still required.

Coverage report: `CONTRACT_COVERAGE.md` (regenerate with `node contract/run.js --write-coverage`
or `bin/contract-check --full`). Contract mechanics: `contract/README.md`.
