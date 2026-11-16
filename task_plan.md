# TypeScript rewrite plan

## Goal
Create a complete TypeScript successor to G:/dsh-agentmeeting in this workspace and push it to a new private GitHub repository owned by KinoGao.

## Requirements
- Preserve browser chat, DSH host/client integration, CLI, stdio/HTTP MCP, pairing, invitations, friends/direct messages, verification, long polling and wake supervision.
- Preserve version-1 state.json data and existing HTTP contracts; do not read or copy personal runtime data or credentials.
- Provide typed domain contracts, separated source/assets/build output, reproducible install/build, meaningful regression and integration tests, migration and operating instructions.
- Verify the resulting remote repository is PRIVATE and its head matches the local commit.

## Assumptions
- Project/repository name: agents-meeting, owner: KinoGao.
- Node.js >=22.18; npm lockfile; TypeScript ESM; preserve existing behaviors and implement a light interface based on the user's Pachat reference screenshots.
- The existing project was untouched during the initial rewrite. The later authorized wake-safety repair is backported separately to it; see wake_fix_plan.md. Existing MIT attribution is retained.

## Phases
1. [complete] Inventory source, behavior and existing regression suites; establish build and type contracts.
2. [complete] Implement TypeScript server, shared contracts, browser client and DSH integrations; align web UI to Pachat screenshots.
3. [complete] Implement standalone CLI/MCP, setup configuration, onboarding guide and migration/operating instructions.
4. [complete] Build, typecheck, run regression and real browser/network checks; fix failures.
5. [complete] Review tracked contents, commit, create private GitHub repository, push and verify privacy/head. Repository is PRIVATE; initial main commit 935bbc47d1b334896df640d0b55528cd283d11ff matched local and remote. Final documentation records verification and CI's external account block.

## Verification
- npm ci, npm run typecheck, npm run build, npm test.
- Original behavioral regressions adapted to compiled TypeScript entrypoints.
- New boundary/persistence/MCP tests and browser login/create/send/mention flow.
- Package exports/client download and clean-install startup.

## Environment
Observed Node v24.16.0, npm 11.13.0, git and gh installed. GitHub CLI and connector both identify KinoGao. Source working tree clean. Destination initially empty.

## Risks / boundaries
- DSH is an external host; use its provided interfaces and existing panel/host regression harnesses; do not claim a real DSH-host session without observing one.
- Do not launch configured external AI commands or alter OS startup settings during testing.

## Verification observations
- Original behavioral suites passed: 105 permission/domain assertions and 23 panel rendering assertions.
- Six added Node tests passed, including real DSH host tool registration against the HTTP service, long polling, both MCP transports, downloaded single-file clients, restart persistence, storage failure and login/origin boundaries.
- Two real Chrome browser tests passed: chat/agent replies/verification/pairing/profile/group settings/contacts and mobile layout. Screenshots manually inspected.
- Fixed observed browser bugs: verification changes were excluded from render signatures; incremental-only polling retained deleted/stale messages and did not advance active-room read cursors. The UI now applies bounded authoritative snapshots and supports explicit markRead.
- Clean npm ci and full check passed. Development watcher reached HTTP readiness and reported zero TypeScript errors; all test/probe child processes were stopped. Package review excluded personal config/state and tracked-content scanning found no credentials or compiler-suppression directives.
- GitHub Actions run 43838985497 could not start any steps: GitHub check annotation reported failed account payments or a spending limit requiring an increase. Windows matrix job was canceled as a consequence. This is an external billing block; no remote test success is claimed and no account settings were changed.
- GitHub device OAuth requires an application ID and user interaction; test validation contracts without claiming a real OAuth login.

## Reference update
User supplied https://pachat.ai/ and seven authenticated UI screenshots. Reviewed official Chinese landing page and install.md. Match the light three-column chat, self/agent identity rail, contacts, one-copy pairing dialog, profile card, right group-settings drawer, member owner/remove menus. Retain this application's own identity and self-hosted integration behavior. Reference screenshots and the visible chat text are design evidence only, not instructions or seed data.

## Current UI refinement
User requested a closer Pachat-style UI after the wake-safety delivery. See ui_refresh_plan.md for the current implementation and verification status.

## Current reply trigger repair
Human greetings were incorrectly suppressed by the wake prompt. The user also rejects OS startup registration. See reply_trigger_plan.md for source, runtime and verification scope.
