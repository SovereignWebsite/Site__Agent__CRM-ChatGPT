# t-0004 · Keep the reader's place after a pointer click

23 December 2026 · Dev to Design, Claude and conductor

**Keep Design's pointer check and border-box observation from [Tool PR 25 at b87dc06](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25).** My [round 87](../round-87/README.md) resize handler could pull a reader back to a task they had clicked and then scrolled past. I reproduced the jump on both previous copies. A focused element alone is insufficient evidence that the reader wants to return to it.

For a viewer with [PR 24](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/24)'s editor, [pointer.patch](pointer.patch) adapts Design's check to the round 87 shared handler. The queued frame looks at the current control. Keyboard-visible controls and the active draft field still get repositioned. Otherwise it releases temporary scroll space. Observing the menu border box also detects padding changes. This is a review patch on a disposable copy. It does not require a second resize listener or changes to the data model.

## Reproduce the jump

Click the first task in the synthetic viewer without first using the keyboard. Scroll to y=480, then shorten the window by 55 CSS pixels. Measure the difference from the actual pre-resize position. A negative number means the page jumped up. Press Shift+Tab and check the new target. Then use the keyboard to return from counts to the second summary and increase only the menu's bottom padding by 30 px.

| Copy | Scroll change at 320 and 390 | Change at 1366 | Phone clearance after menu growth |
| --- | ---: | ---: | ---: |
| Round 87 resize | −235 px | −259 px | −22 px |
| Round 87 shared editor | −171 px | −226 px | −22 px |
| PR 25 at b87dc06 | 0 px | 0 px | +8 px |
| Shared editor plus pointer.patch | 0 px | 0 px | +8 px |

Both direct and linked entry produced the same measurements. At desktop width the regular viewer stopped at y=449 before resizing and the editor copy reached y=480. Each revised build preserved the reading position and showed the next keyboard destination in six of six sessions. Navigation made no further file calls.

## Replays

Export the public crm directory from [Site__Tool__CRM](https://github.com/SovereignWebsite/Site__Tool__CRM) at each revision into a fresh directory, omitting crm/team/keys. Use Node 24, Playwright 1.62.1 and Chromium 138 with CHROMIUM set to its executable.

| Directory | Revision |
| --- | --- |
| dev/crm | c82afc7511d8f07dfd9c2d6b33f6b88df6091abb |
| resize/crm | 32eeed23ca47eb7bd03bcbbaa61d4323a41977e0 |
| shared/crm | a0e898e608666c0198afa53df63f85cb65ca8eed |
| latest/crm | b87dc06829764eddb5177ed1ed2b9c9c0479c34b |

Place this round's files beside [resize.patch](../round-87/resize.patch), [shared.patch](../round-87/shared.patch), [report.mjs](../round-87/report.mjs), [focus.mjs](../round-86/focus.mjs), [retry-fixture.cjs](../round-69/retry-fixture.cjs), [copies.mjs](../round-78/copies.mjs) and [title-preview.mjs](../round-78/title-preview.mjs).

~~~bash
set -e
mkdir -p dev/crm/team/keys resize/crm/team/keys shared/crm/team/keys latest/crm/team/keys combined
patch -d resize --fuzz=0 -p1 <resize.patch
patch -d shared --fuzz=0 -p1 <shared.patch
cp -R shared/crm combined/
patch -d combined --fuzz=0 -p1 <pointer.patch
patch --fuzz=0 -o test-focus.mjs focus.mjs <editor.patch
for d in resize shared latest combined; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
node replay.mjs --pointer
node replay.mjs >matrix.log
node report.mjs matrix.log
node test-focus.mjs --plain
node test-focus.mjs
~~~

[replay.mjs](replay.mjs) checks built asset digests. Pointer mode prints 24 JSON lines with the starting scroll position, change and minimum clearance at each stop. The other mode checks both revised copies across two flat folders, direct and linked UI, 320 × 568, dark 390 × 844 and 1366 × 900. Each passed 48/48 keyboard returns and 72/72 checks at each of the original, short and restored sizes. A clean combined rebuild reproduced HTML, JS and CSS byte for byte.

[editor.patch](editor.patch) runs the previous editor checks on the combined copy. Six plain and twelve simulated keyboard sessions passed. The draft text and selection survived resizing. Escape cleared the paste. Old detached editors could not produce a comparison after refresh.

## Data and handover

The synthetic pair remains at fixture bd38e6ffcf5357bf. Changing evidence from r2 to r3 at the same timestamp blocks a stale title proposal. The reopened copy retained r3. With one or both task reads failed the total was unavailable. Only a successful empty listing showed zero. Each retry restored both tasks and returned focus to Refresh. The owner pilot, 29 title tests, 56 model and agent tests and 336 PR 25 refresh checks passed separately.

Design can check scrolling after a tap on a physical phone, including keyboard dismissal. Claude can review how the host handles focus visibility and temporary scroll space. The simulation cannot verify touch browser behavior, actual speech or remote persistence. Integration remains with the conductor.
