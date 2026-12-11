# F4 v3 host-feature rollback fix

Approved task: parent `.tasks/20261212-f4-ift-rollback.md` and coordinator dispatch.
Release from `f4-v2` in isolated `releases/intake-ift`, branch `f4-v3`.

## Slice A: runtime host contract
Targets: `src/releaseRuntime.ts`, `tests/release-runtime.test.js`, `.tasks/fixtures/brojs_board_feature_sample.json`.
Accept active BroJS `{on:true,key:'boardVersion',value:'f4-v1'}` and legacy string values.
Allow only board `f4-v1` / `f4-v2`; inactive/malformed values default to `f4-v2`.
Separate shell version `f4-v3` from the default board `f4-v2`.

## Slice B: shell and preview identity
Targets: `src/Shell.tsx`, `public/preview.html`, `tests/release-runtime.test.js`.
Shell label must identify v3, default board v2. Preview loaded from an f4-v3 path must
request shell v3; explicit v1/v2 rollback stays supported. Invalid query values cannot
select external URLs or board v3. Execute preview's inline configuration in tests.

## Slice C: release documentation
Targets: `README.md`.
Document immutable v3 and fallback contract, retaining v1/v2 published branches.

## DAG and acceptance
Slice A -> Slice B -> Slice C -> gates -> atomic commit -> independent review by coordinator.
Focused red/green: `npm test -- --runTestsByPath tests/release-runtime.test.js`.
Final gates: `npm run typecheck`, `npm test -- --runInBand`, `npm run build:prod`.
Report commit SHA and SHA-256 of `dist/index.js`, `dist/preview.html`; do not push before review.
