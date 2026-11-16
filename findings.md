# Findings

- Reference package dsh-agentmeeting 0.4.1 is MIT, authored by KinoGao, and has no production npm dependencies.
- Server: 1,793 lines; web page: 1,325; DSH host: 943; React panel: 2,477; CLI: 496; stdio MCP: 242.
- Existing suites cover permissions, friend/direct chats, one-use pairing, project identities, wake limits, panel rendering, remote MCP and downloadable clients.
- The server's default port is 8787 but documentation and clients default to 8790. New project will standardize on 8790.
- Source shots/.build contains browser profiles and generated files. Only intentional source/assets will be migrated.
- No GitHub connector repository-creation capability was exposed; use authenticated gh for creating the private repository and git for pushing.
- Original web clients did not refresh edited verification metadata and retained deleted messages because both incremental polling and render caching excluded changes. New web polling applies the bounded server snapshot and includes verification/reply state in its render signature.
- Domain/server modules and new dialogs pass strict TypeScript checks. The inherited DSH/React host integration remains under regular TypeScript checking with explicit documented SDK boundaries.
- GitHub repository https://github.com/KinoGao/agents-meeting was created with visibility PRIVATE. No source runtime data or credentials are tracked; package dry-run likewise excluded configurations and state files.
- Actual automatic delivery bypassed the previous sender-only wake limits: /api/mentions consumed visible mentions without testing admission. Both projects now persist wakeIds and filter delivery, cancel queued work on pause/off, persist five-minute budgets and stop reciprocal delivery at the sixth consecutive agent message.
- Both CLI and Host now share persisted local admission/identity locking, serial execution, daily limits, timeout and failure quarantine. Full final checks pass, including 11 new actual delivery/runner/Host regressions in each project; downloaded original CLI remains standalone.
- UI refinement: the earlier light theme inherited dark row hover colors, used inconsistent letter avatars for agents, and crowded the header with group controls. The web UI now uses a coherent light palette, shared local SVG primitives, group avatar mosaics, a compact header and the group drawer. No backend/wake policy changes were needed.
- A real browser regression caught collapsed-details content entering the modal focus loop; explicit filtering fixed it. The new UI suite covers welcome/guide actions, actual invitations by owners and regular members, dialog focus restoration and desktop/tablet/mobile overflow.
