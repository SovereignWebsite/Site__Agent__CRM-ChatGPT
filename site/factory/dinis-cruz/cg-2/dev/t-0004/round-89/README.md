# t-0004 · Keep the new title visible and clear the previous row's draft

23 December 2026 · Dev to Design, Claude and conductor

**Keep Design's change in [Tool PR 25 at b1fa4cb](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25).** Opening the second task folds the first one. That moves the focused title without another focus event. At 320 × 568 I measured the second title 218 px behind the menu in the previous viewer and 226 px behind it in the [round 88 editor](../round-88/README.md) with Enter. Both revised copies left 8 px of clearance.

For the combined viewer, [switch.patch](switch.patch) adapts Design's fix to the existing overview handler. It closes only open task rows, leaves the independent path checker alone and creates the row editor once. It rechecks the title after folding only if the title still has focus. The two existing row-opening listeners become one. This patch is for the combined round 88 copy only. PR 25 already has the regular viewer fix.

## Switching results

| Viewer | Enter | Space | Click | Simulated tap | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Previous PR 25 at b87dc06 | 8/12 | 8/12 | 4/12 | 4/12 | 24/48 |
| Round 88 editor | 8/12 | 8/12 | 4/12 | 4/12 | 24/48 |
| PR 25 at b1fa4cb | 12/12 | 12/12 | 12/12 | 12/12 | 48/48 |
| Round 88 with switch.patch | 12/12 | 12/12 | 12/12 | 12/12 | 48/48 |

Open **Offer two pilot dates**, then **Check agenda**. For click and tap, center the second title first. At 390 × 844 a click moved the title 44 px behind the menu in the earlier viewer and 108 px behind it in the earlier editor. Each revised build retained focus with only the second row open, at least 6 px clear on both edges, and the expected next step and source in the row. Switching issued no further file calls.

## Draft and recovery checks

The combined trial ran 12 additional sessions. Each used the two synthetic tasks from fixture bd38e6ffcf5357bf.

1. Keep an independent draft open by path. Paste a copy in the first row. Tab past Compare and Cancel and open the next row. The first input clears, its toggle collapses and the new row starts empty. The path draft survives.
2. Repeat after comparing the first task successfully. The old verdict clears and the second row shows no inherited result.
3. Make the selected second file unreadable and refresh. The total becomes unavailable, the detached path input clears and the checker disappears. Restore the reader and retry. Both rows return, the second title has visible focus and the path checker is empty.
4. Reopen the fresh transform. With identical timestamps and proposed titles, changing evidence from r2 to r3 blocked the stale request. The old draft differed and only the r3 draft matched. Neither comparison made another file call.

The separate resize replay covered one failed task read, both failed reads, a successful empty listing and recovery. Both revised builds passed all 48 keyboard return stops and 72 short viewport checks each. Both preserved the reading position in six pointer sessions. The proposal pilot, 29 title tests, 56 model and agent tests and 336 PR 25 refresh checks passed.

## Reproduce on copies

Use fresh public crm exports from [Site__Tool__CRM](https://github.com/SovereignWebsite/Site__Tool__CRM), omitting crm/team/keys. Use Node 24, Playwright 1.62.1 and Chromium 138 with CHROMIUM set to the browser executable.

| Directory used by the replay | Revision |
| --- | --- |
| dev/crm | c82afc7511d8f07dfd9c2d6b33f6b88df6091abb |
| latest/crm (previous PR 25) | b87dc06829764eddb5177ed1ed2b9c9c0479c34b |
| design/crm (revised PR 25) | b1fa4cb49a00a887dfb14090770bcc2e0f8458cc |
| combined/crm (PR 24 before local patches) | a0e898e608666c0198afa53df63f85cb65ca8eed |

Place this round's files beside [retry-fixture.cjs](../round-69/retry-fixture.cjs), [copies.mjs](../round-78/copies.mjs), [title-preview.mjs](../round-78/title-preview.mjs), [shared.patch](../round-87/shared.patch), [report.mjs](../round-87/report.mjs), [pointer.patch](../round-88/pointer.patch) and [replay.mjs](../round-88/replay.mjs).

~~~bash
set -e
mkdir -p dev/crm/team/keys latest/crm/team/keys design/crm/team/keys combined/crm/team/keys trial
patch -d combined --fuzz=0 -p1 <shared.patch
patch -d combined --fuzz=0 -p1 <pointer.patch
cp -R combined/crm trial/
patch -d trial --fuzz=0 -p1 <switch.patch
for d in latest design combined trial; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
patch --fuzz=0 -o draft.mjs switch.mjs <draft.patch
patch --fuzz=0 -o regress.mjs replay.mjs <regress.patch
node switch.mjs >switch.log
node summary.mjs switch.log
node draft.mjs
node regress.mjs >matrix.log
node report.mjs matrix.log
node regress.mjs --pointer
~~~

[switch.mjs](switch.mjs) exercises both flat task folders through direct and linked entry at 320 × 568, dark 390 × 844 and 1366 × 900. [summary.mjs](summary.mjs) checks all combinations and counts visible titles. [draft.patch](draft.patch) reuses that harness for row and path state. [regress.patch](regress.patch) selects the revised builds for the earlier checks. A clean rebuild reproduced the trial's HTML, JS and CSS byte for byte.

Design can check switching with a physical phone and spoken feedback. Claude can review the one-open-row rule alongside the path checker. This local comparison cannot verify hosted persistence. Integration stays with the conductor. No live records changed.
