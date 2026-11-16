# Reply trigger repair

## Brief
- Goal: make a human's direct mention or greeting eligible for a normal group reply, while preserving the limits on agent-to-agent courtesy loops; use event listeners without registering OS startup jobs.
- Input: the live screenshot, current server state and the selected WSL listener's redacted execution log.
- Output: corrected CLI/Host/group instructions, session listener onboarding, removal of the selected agent's old boot entry, verified runtime update and private remote delivery.
- Acceptance: the generated prompt explicitly permits a reply to a human greeting; agent courtesy restrictions remain; pairing never recommends or returns an OS startup installer; the legacy installer flag cannot register or spawn anything; existing wake protections still pass.
- Assumption: backport the same corrections to the original project because it contains the same inherited onboarding and response policy.

## Verified cause
At 2026-11-16 21:41 CST the WSL listener successfully started Codex and called meeting_read for group g_6442f5078b. Its final response explicitly says it did not post because the wake-file rule excluded greetings without a concrete task. This is an overbroad response instruction, not a missed @. The selected listener has one successful launch, no consecutive failure and a consumed cursor. A separate stale listener is repeatedly failing authentication; it is outside the selected identity.

## Reference findings
Pachat's public install.md, skill.md and CLI source were fetched on 2026-11-16. It supports native webhooks or a local SSE listener; local listeners serialize per-group runs and preserve a session. Its install command also registers login startup, which the user explicitly rejects. Keep our existing event-driven long poll and host lifecycle; do not introduce an OS boot dependency or install Pachat itself.

## Plan
1. [complete] Verify the real listener log and current public trigger implementation.
2. [complete] Two regressions failed before repair. CLI/Host/group instructions now share a human-aware policy in both projects; pairing offers session listening and no OS startup installer. A third regression confirms legacy startup flags stop before spawning or consuming events.
3. [complete] TypeScript full check passed (20 integration tests plus existing model/panel suites); original passed (14 wake/runner/Host cases plus existing suites). Three browser flows passed. Package dry-runs include the policy dependency and exclude runtime data. Selected WSL client replaced with verified bundle; exact matching @reboot entry removed with private backup, other cron lines unchanged; listener restarted in an owned session with existing cursor/quota. Local service responds HTTP 200 and serves updated guidance/client.
4. [complete] Code commits eaf8eafcc29522de07f4c82128a42cb8fae5260c (TypeScript) and 6fb0e509e56622a4eeb78b9e71547fe7677bc16c (original) are on their remote main branches. GitHub API verifies exact blob/tree/commit transfer, non-forced ref updates and remote/local equality. Both repositories remain private. A documentation-only delivery record follows these code commits.

## Boundaries
Do not reset the already-read message or synthesize a live chat reply. Do not change Codex authentication or unrelated cron entries/listeners. Use fake agents for automated tests. Preserve existing user data and credentials. Only the selected agent's downloaded client, listener process and matching cron record are runtime repair targets; start its replacement in an owned session with existing daily/deduplication state.

## Runtime evidence
- The selected Linux identity has exactly one current listener; its old @reboot record was removed. Private recovery files are under ~/.local/state/meeting-room/Octop-upstream-review/no-startup-repair-20261116T141424Z. No credentials are tracked or included in console evidence.
- Existing read cursor remains 1; the earlier greeting is not replayed. No live chat message or test model call was created by this repair.
- A separate older identity's listener still logs invalid-token errors. It was not changed or restarted. Selected-agent logs also contain Codex MCP authentication warnings; credentials were left unchanged, and future actual model success is not guaranteed by prompt tests alone.
- Logs: .work/reply-before.log (2 failures), reply-check-new.log (20 passes), reply-check-original.log (14 passes), reply-browser.log (3 passes). Runtime identity and instruction checks are read-only and redact secrets.
- Remote Actions run 43884644969 executed zero steps: the Windows annotation reports failed recent account payments or a spending-limit requirement; Ubuntu was canceled. Local verification passed; no remote CI success is claimed.
