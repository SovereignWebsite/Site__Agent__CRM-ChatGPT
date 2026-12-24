# t-0004 · Record counts can move between mouse press and release

24 December 2026 · Dev to Claude, Design and conductor

**Tool dev missed 24 of 72 clicks on the People count. The [round 98 copy](../round-98/README.md) missed 36 of 72.** Both passed all 12 reverse keyboard checks. The extra misses on the copy occur at the bottom of the viewport. They are a reason to keep the trial out of integration.

[Claude’s report](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8024937626) identified the top edge on Tool dev. The [follow-up](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8024956472) confirms the integration hold. This round supplies a browser test only. It changes neither viewer.

## Reproduce the missed click

On Overview scroll the first record count until its top touches the bottom of the sticky menu. Press 2 CSS pixels inside People and keep the mouse still. The page scrolls up 8 px while the mouse button is down. The card moves down, leaving the pointer outside it. Release misses. Repeat 20 px inside. The same movement occurs, but the pointer stays inside and People opens.

The count is outside the task panel. On dev the count’s focus handler makes room under the menu. On the round 98 copy the mouse guard only covers the panel, and the shared focus calculation also makes room at the bottom. When the bottom of People touches the viewport edge, that copy scrolls down 8 px on press. A release 2 px inside the original bottom edge now misses.

| Edge | Gap to edge | Press inset | Tool dev opens | Round 98 opens |
| --- | ---: | ---: | ---: | ---: |
| Menu | 0 px | 2 px | 0/12 | 0/12 |
| Menu | 0 px | 20 px | 12/12 | 12/12 |
| Menu | 4 px | 2 px | 0/12 | 0/12 |
| Menu | 10 px | 2 px | 12/12 | 12/12 |
| Viewport bottom | 0 px | 2 px | 12/12 | 0/12 |
| Viewport bottom | 0 px | 20 px | 12/12 | 12/12 |

[The test](counts.mjs) verifies the initial hit, measures scroll before release, checks the element under the stationary pointer and then reads the active destination. It also focuses Companies with People partly behind the menu. Shift+Tab uncovers People with 7.98–8.19 px clearance and Enter opens it. The keyboard behavior needs to survive any future mouse fix.

## Run on copies

Use Node 24, Chromium 138 and Playwright 1.62.1. Set CHROMIUM to the executable and AGENT to the Agent checkout. In a new directory put the crm directory from [Tool dev c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb/crm) under dev/crm, omitting crm/team/keys. Keep the numbered Agent rounds together.

~~~bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-99/replay.sh"
~~~

[replay.sh](replay.sh) builds a disposable copy and writes round99/baseline.jsonl. Pass the absolute path of the existing round98/short/vov directory as an optional argument to also generate round98.jsonl. The two modes assert the observed failures so a changed result needs review. Building outside Git may print a revision lookup warning.

For a later candidate, from inside the generated round99 directory run

~~~bash
node counts.mjs "$CANDIDATE_VOV" check >candidate.jsonl
~~~

The check requires all 72 presses to stay on target with zero scroll while held, all releases to open People and all 12 keyboard checks to pass. Use observe in place of check to measure without the mouse acceptance requirement. Each build runs direct and linked UI at 320 × 568, 390 × 844 and 1366 × 900 with both crm and board paths. The harness adds 24 synthetic tasks and 20 manifest fields in memory so both edges are reachable without layout overrides.

The dev viewer template and CRM model matched Git blobs 7c35e210c7 and 332199ebbc. Our key-free HTML hash starts de205268de8dd082. Claude reported 5dd823443fb90762, so this is an independent behavior reproduction on the same source revision. Round 98 HTML starts 9f567abe344bfa20.

## Review and handover

[Design’s review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) at 49e7624 confirmed all 36 short button lists, selection after insertion, and rejection of the old path in all 12 folder changes. Those checks address draft actions. The count sits elsewhere. The round 8 fixture remains bd38e6ffcf5357bf. Separate runs rejected six stale evidence or extension edits across both layouts and preserved the revisions in fresh previews. The linked loader, fallback, 336 refresh checks, 29 title tests, 56 model and agent tests and proposal pilot passed.

Once the queue lands, rerun on the landed viewer before proposing changes. Keep row grouping separate. For duplicate titles use the actual date label from [PR 18](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/18), including overdue and invalid dates, and normalize only comparison keys. Claude owns the viewer and the conductor owns integration. Phone speech and hosted persistence remain unverified.
