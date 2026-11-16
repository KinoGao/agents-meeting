# Automatic wake repair (both projects)

## Goal / scope
Repair reciprocal mention loops in this TypeScript project and G:/dsh-agentmeeting; improve automatic runner limits, add real listener/process regressions, and push each repository's main branch without modifying live state, credentials, billing or startup settings.

## Frozen acceptance
- Mention visibility is independent of automatic wake eligibility. Disabled agent-to-agent wake, paused groups and exhausted budgets must not reach the actual automatic listener.
- Pausing or disabling reciprocal wakes cancels queued automatic work; re-enabling does not replay canceled work. Newly authorized messages continue normally.
- Automatic relay stops on the sixth consecutive agent message. Human intervention remains available; pause applies to automation, not manual message posting.
- A watcher serializes execution, persists deduplication and daily counts, enforces a configurable default 100 starts/day and 15-minute timeout, stops after three consecutive failures, and rejects duplicate local watchers.
- Actual isolated HTTP/CLI/Host tests verify behavior; no paid model invocation or real account data is used.
- Preserve current protocol/data compatibility; legacy unclassified historical mentions do not automatically launch agents.
- Push both repositories and verify exact remote heads; TypeScript repository remains PRIVATE. No npm publish or live-service restart is requested.

## Design / alternatives
Use persisted per-message wake recipient metadata and a shared delivery predicate. Recomputing only from visible mentions would reauthorize suppressed historical work and spend budgets repeatedly. Keep the current bounded five-minute wake budget; add local daily/run limits rather than introducing Pachat's ten-minute delay into development conversations.

## Work phases
1. [complete] Inspect both repositories and freeze before-fix failing listener tests. Remote API heads match local parents; git transport fetch remains unreliable.
2. [complete] Implement server wake ledger, cancellation and sixth-message circuit breaker in both projects.
3. [complete] Implement/persist watcher admission, single-flight execution, timeouts and Host followup protection. Original standalone CLI download inlines its shared runtime.
4. [complete] TypeScript full check passed (17 integration cases plus existing model/panel assertions); original npm test passed (11 added cases plus existing assertions). Both browser flows passed. Runtime parity, package contents and diff checks passed. Defaults, recovery and limits are documented.
5. [complete] Both reviewed code commits are on remote main with exact SHA/tree verification and PRIVATE visibility: TypeScript 0cd49bb9ec21be123cf478bbf8d9d954093c5e54; original d05ea26c0c91cab67eff2a0a5ff2ec2da781f4a6. Normal Git transport timed out, so authenticated GitHub Git-object API transferred the exact commits and performed non-forced fast-forward ref updates. Documentation-only delivery records follow these code commits.

## Initial evidence
Previous probe on 06d9071 delivered 14 alternating replies despite pause at round 7; disabled/paused/over-budget mentions also reached /api/mentions. Sender-only woke assertions did not cover this. Both initial working trees are clean on main; original is 0.4.2 at 6dec926 and new project is 1.0.0 at 06d9071. Fetch is in progress before edits.

## Boundary / risk notes
Already-running external agents can still post; this repair controls future automatic launches and runner lifetime. Arbitrary agents ignoring the protocol or manually sending messages are outside the automatic guard. Runner state persists by service/token identity and is local to its machine; it is not a distributed execution lease. Preserve original repository implementation language while backporting equivalent behavior.

## Final verification notes
- Before-fix real delivery failed five policy cases; the same cases now pass in both repositories. A separate run against the original committed baseline still fails the disabled-wake case.
- Windows checks use temporary service data and generated fake agents. DSH integration is exercised through the Host harness; a real installed DSH session and Linux execution are not claimed.
- One repeated legacy model run randomly selected occupied port 18789 and failed before its assertions. The occupying service was left alone; a new isolated run passed the full check. The legacy fixture's random-port behavior remains a known test limitation.
- No live service restart, production state access, npm publication, paid AI execution or account billing change.
- GitHub Actions run 43870515799 failed before any steps ran: the Windows job annotation reports recent failed payments or a spending-limit increase requirement; the Ubuntu job was canceled. Remote CI remains unverified, with local checks passing. Account/workflow settings were not changed.
