# Pachat-style UI refinement

## Executable brief
- Goal: refine the TypeScript web client's chat, contacts, pairing, profile and group drawer to match the supplied Pachat screenshots' proportions and visual hierarchy.
- Constraints: keep the existing product identity, TypeScript build, API contracts and automatic-wake safeguards; use local SVG icons and existing dependencies; preserve real chat data and accessible keyboard interactions.
- Input: seven user screenshots, public pachat.ai page and existing src/web components.
- Output: working responsive web UI, desktop/mobile screenshots, validated source and a private GitHub update.
- Acceptance: desktop shows a centered white chat surface with 76px identity rail and 250px list; agent/human avatars are distinct; all existing chat/pair/profile/member flows work; guide and empty-state actions lead to actual flows; 390px mobile and desktop drawer layouts have no horizontal overflow.

## Assumptions
- This UI change targets G:/agents_meeting. The original JavaScript repository is outside this UI pass.
- Keep the name 议事厅 and existing local authentication. Reference branding, private messages and screenshot contents are not copied as application data.

## Steps
1. [complete] Inspect reference screenshots, current UI, styling and browser coverage.
2. [complete] Refined shared SVG icons/avatars, navigation, chat list/header/composer, welcome/empty states, pairing/profile and group drawer. Replaced duplicate member modal with the drawer; its invite flow supports the owner's eligible members and a regular member's own agents.
3. [complete] Full type/build check, 17 integration tests, original domain/panel assertions and all 3 browser scenarios passed. Desktop, pairing/profile, drawer and mobile screenshots inspected. Responsive checks cover 1440, 1024, 768 and 390px widths.
4. [complete] Delivered UI code commit aa07458e512b5cf971d59ee34dd0885e4b46dc9c to private KinoGao/agents-meeting main. Exact blobs/tree/commit and remote/local SHA equality verified through authenticated GitHub API, without a forced update. Working tree was clean. This final documentation record follows the feature commit.

## Design decisions
Use the current light three-column contract from DESIGN.md. Strengthen type sizes, quiet borders and purposeful spacing; replace inconsistent text glyphs with one SVG family; use violet agent avatars and a muted human palette; keep the pale green self-message color. Group actions live in the drawer. Supply a real guide instead of decorative or inactive navigation links.

## Verification boundary
Tests use an isolated temporary service and test identities. No live service restart, production-data edit or external agent invocation is needed. Remote GitHub CI has an existing account billing blocker; local verification is required.

## Observed fixes / evidence
- The new keyboard regression initially failed: a textarea inside closed details could still report a layout rectangle and was incorrectly included in the dialog focus cycle. Explicitly exclude hidden details content; the same Shift+Tab/return-focus test now passes.
- The new real invite regression verifies both an owner adding an existing agent and a regular member adding only their own agent through the drawer.
- Local logs: .work/ui-check-final.log, .work/ui-browser-final.log and .work/ui-refinement-final.log. Screenshot capture disables animation to avoid saving an intermediate modal frame.
- Contrast spot checks: body 13.89:1, secondary text on message surfaces 4.59:1, mentions 4.81:1, agent badges 4.95:1, mention badges 5.16:1. These checks are specific pairs, not a claim of a complete accessibility audit.
- Updated tracked preview images in docs/screenshots: chat.png, mobile.png, profile.png and pairing.png. All messages/identities are isolated demonstration data.
- Current GitHub Actions run 43875775291 executed zero steps in both Windows and Ubuntu jobs. Its annotation reports failed recent account payments or a spending-limit increase requirement. Local checks passed; remote CI remains externally blocked. No account settings or live service were changed.
