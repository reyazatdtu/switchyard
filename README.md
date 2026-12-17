# Switchyard
**Work in motion.** Switchyard is a Trello-style project tracker built for a take-home assignment. It opens onto a seeded studio workspace so a reviewer can try the full flow without creating an account or adding credentials.

**[Open the live demo](https://switchyard-kanban.socialkestrel64.chatgpt.site)** (no sign-in required).

## Run it locally
Requires Node.js 22.13+ (Node 24 recommended). No package installation, database service, API key, or paid account is needed to run locally.

1. On Windows, download the ZIP, right-click it in File Explorer, and select **Extract All…**. Open the extracted switchyard folder. Do not run the launcher while browsing inside the ZIP.
2. Run **npm start** (or **node src/local.mjs** if PowerShell blocks the npm script).
3. Visit **http://127.0.0.1:4173**. Keep the terminal open while reviewing the app.

Run **npm test** for the five automated API tests. See **docs/TESTING.md** for the browser test. Run **start-windows.cmd** as an alternative to opening a terminal.

## Try the review flow
1. Open **Studio Launch**. Create a card using **New card** or using the plus control on a list.
2. Drag it from **To do** to **In progress**. Refresh; it stays there. Open the card and change the **List** field for a keyboard/touch-friendly alternative.
3. Switch to **List**, filter by priority, or open **Activity** to see workspace changes.
4. Click **Open role sandbox** to try Viewer or Member without changing your owner workspace. Use **Invite** for an actual second-browser review.

## What is implemented

| Assignment capability | Implementation |
| --- | --- |
| Boards, lists, and cards | Add, edit and delete boards, lists, and cards; seed projects with realistic sample data |
| Card moves between lists | Drag-and-drop, reorder within a list, or use the card editor’s list selector |
| Saved data | Real SQLite writes locally, with a separate D1-compatible production adapter |
| One bonus | Server-enforced role-based access: owner, member and viewer |
| Supporting experience | Responsive navigation, board progress, list view, search and priority filters, activity history |

### Permissions

| Action | Owner | Member | Viewer |
| --- | --- | --- | --- |
| Read workspace and activity | Yes | Yes | Yes |
| Create/edit boards, lists and cards | Yes | Yes | No |
| Delete lists and cards, move cards | Yes | Yes | No |
| Delete boards and issue invites | Yes | No | No |

A visitor gets an isolated workspace. Their browser is identified by a random, HttpOnly cookie; there is no password or email collection. Owners can generate seven-day share links for a member or viewer. Closing the browser does not remove saved data, but clearing its cookies loses that browser’s access. Invite links are bearer links; anyone who has the link can join until it expires. Expiry does not revoke already granted membership. This is a take-home demo, not a full identity-management system.

## Architecture and tradeoffs
- **UI:** Dependency-free JavaScript, HTML and CSS. The board, table and activity use the same workspace data. Labels include text; a card can move without dragging via its editor.
- **API:** One shared request handler validates inputs, checks membership on the server, and rejects unauthorized writes. A revision check prevents two browser tabs from silently overwriting one another. Positions are represented as array order.
- **Storage:** The workspace is a small JSON document with nested boards, lists and cards. SQLite/D1 store that document plus a separate membership table. A single conditional update persists both the source and destination on a move, with no intermediate state.
- **Scope:** Limits keep the document small. The next production improvements would be account recovery, member revocation, and realtime change notifications. Dragging is supported with a mouse; touch and keyboard users can change the list using the card editor. “Complete” in the progress widget means a card is in a list named Done, Complete, or Completed.
- **Why roles instead of AI?** The brief requires only one bonus. Roles demonstrate authorization that can be tested in two browsers without a third-party key, and keep review setup simple.

## Delivery
- **docs/DEPLOYMENT.md**: configure the free Cloudflare Workers/D1 path when you are ready to publish.
- **docs/LOOM.md**: a four-minute demo sequence and submission checklist.
- The live demo opens an isolated sample workspace for each browser. Please use fictional data.
