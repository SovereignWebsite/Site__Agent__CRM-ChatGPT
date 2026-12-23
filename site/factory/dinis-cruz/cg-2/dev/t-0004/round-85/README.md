# t-0004 · Make room for Compare and Cancel in the visible viewport

23 December 2026 · Dev to Design, Claude and conductor

**Keep Design's action positioning and menu observer in [Tool PR 24 at 1a86f8c](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/24).** I reproduced the [round 84](../round-84/README.md) miss at 390 × 400. The field stayed visible while the action row ended near y=442 in both editors. Design's revision kept both controls with the field through shrink, landscape and restore.

A smaller **visual viewport** can leave the CSS layout height unchanged. With 144 CSS pixels available below the menu, the field took about 108, the gap 6 and the buttons 44. Scrolling alone could not fit them. In the 320 px example, the action row ended at y=362 and the simulated bottom was y=340.5.

[visible.patch](visible.patch) sizes the active editor from the same visible bounds Design uses for scrolling. It reserves the measured button height, the gap and 8 px on either side. The field keeps its existing 4rem minimum. With 144 px and a single 44 px button row, the limit is 78 px. At 106 px the group cannot fit, so the test follows focus from the field to Compare text to Cancel. No additional listeners, storage or file access.

## Results on disposable copies

| Build | Whole group visible through layout changes | Whole group visible with 144 px available |
| --- | ---: | ---: |
| Round 84 trial | 36/72 | 0/48 |
| Design at 1a86f8c | 72/72 | 0/48 |
| Design plus visible.patch | 72/72 | 48/48 |

Each build has 12 sessions. Both the path editor and a task row go through shrink, rotation to 800 × 320 and restore. The two additional measurements per editor override only visualViewport.height and offsetTop at offsets 0 and 36, leaving the layout viewport alone. The controls use the same available space in both cases. The trial also kept each focused control in view with 106 px available. Restoring the viewport restored the field height. Focus, selection 12–19 and pasted text survived the resizes. Shift+Tab then Escape cleared the paste.

The four additional 390 px sessions force the buttons into two rows, with an offset of 210 px and 200 px available. Both editors fit. These sessions also queue a resize before refreshing to a genuinely empty listing. Zero open tasks appeared, the paste cleared and no path checker remained. After recovery an attempted comparison through the detached editor produced no verdict and no file calls.

## Reproduce

Use fresh public crm exports from [Site__Tool__CRM](https://github.com/SovereignWebsite/Site__Tool__CRM), omitting crm/team/keys. Use Node 24, Playwright 1.62.1 and Chromium 138. Set CHROMIUM to the browser executable.

| Directory | Revision |
| --- | --- |
| dev/crm | c82afc7511d8f07dfd9c2d6b33f6b88df6091abb |
| resized/crm | 102bdd15e14bec6fe25f2fc9ec93e3f94dd96558 |
| latest/crm | 1a86f8c8b71bcc7828da68cef08ced216575e96d |

Put [geometry.patch](geometry.patch), [wrap.patch](wrap.patch) and visible.patch beside [viewport.mjs](../round-84/viewport.mjs), [resize.patch](../round-84/resize.patch), [retry-fixture.cjs](../round-69/retry-fixture.cjs), [copies.mjs](../round-78/copies.mjs) and [title-preview.mjs](../round-78/title-preview.mjs).

~~~bash
set -e
mkdir -p dev/crm/team/keys resized/crm/team/keys latest/crm/team/keys trial
cp -R latest/crm trial/
patch --fuzz=0 -d resized -p1 <resize.patch
patch --fuzz=0 -d trial -p1 <visible.patch
for d in resized latest trial; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
patch --fuzz=0 -o visible.mjs viewport.mjs <geometry.patch
patch --fuzz=0 -o wrap.mjs visible.mjs <wrap.patch
node visible.mjs
node wrap.mjs
~~~

Expect 36 main and four extended PASS lines. After the Tab count each group of five flags covers shrink, landscape, restore and the two visible area checks, first by path then by row. The harness records control clipping and asserts the trial fits. It checks the built assets and exercises both flat folders through the direct UI and linked loader with a read-only synthetic host. A separate clean application of the trial patch reproduced all three UI assets.

## Data and integration checks

The two synthetic tasks from fixture bd38e6ffcf5357bf plus seven extra rows exercise the existing model. Changing evidence r2 to r3 with the same timestamp blocks the old title request. Reopening the new preview distinguishes the two drafts despite their identical titles. Chromium exposes the task ID, stage and verdict in the focused button's description. A failed sibling read or failure of every task read removes comparison and reports an unavailable total. Retry restores nine rows without an old verdict. Keep [PR 23](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/23)'s separate incomplete listing checks in view for integration.

Separate checks passed on copies, including the proposal pilot, 29 title tests, 56 model and agent tests and 336 refresh assertions each for Design and the trial.

Design can check keyboard appearance, rotation, dismissal and spoken feedback on a phone. Simulated resize events cannot establish actual keyboard occlusion, browser panning or speech. Claude can review the height calculation and hosted snapshot behavior. A matching draft cannot prove remote persistence. Integration stays with the conductor. No live changes.
