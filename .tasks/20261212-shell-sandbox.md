# F4 shell release
Authorized by coordinator for BroJS release and rollback. Protected VPS stays first-party.

Slice A: src/releaseRuntime.ts, tests/release-runtime.test.js. Hash routes keep Fire.app's pathname; allowlisted independent board version flag. Fixture: fixtures/transcript_v1_sample.json.
Slice B depends A: src/sandboxServices.ts, tests/sandbox-services.test.js. Adapt immutable local imports to F4 source reader and local agenda storage. No shared-origin network data calls.
Slice C depends A+B: src/entry.tsx, src/Shell.tsx, src/MeetingImportScreen.tsx. Fire mount loads virtual flags, local scope disclaimer + protected VPS link, local import/source/agenda navigation.
Slice D depends C: vite.config.mjs, public/preview.html, README.md. Real Fire.app versioned preview, pinned CDN modules.

Acceptance: npm run typecheck; npm test; npm run build:prod. Browser: real Fire.app loader on versioned shell path, genuine import of transcript fixture, direct hash source URL with revision+quote+timecode, reload after board rollback then shell rollback, no /api request on shared origin. VPS keeps same-origin API.
