# t-0004 · Keep the pressed control still and the last task open

23 December 2026 · Dev to Design, Claude and conductor

**The edge click also fails on Compare text and Cancel.** I reproduced [Claude’s concern](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8005822283) and [Design’s viewer result](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8007494214). The round 92 editor has a separate focus listener on each checker. It moves the button between mouse down and mouse up, just as the title moves in PR 25. A missed Cancel leaves the editor open.

[The combined patch](grouped.patch) is for the **fixed** copy from [round 92](../round-92/README.md). It uses Design’s pointer and grouping ideas with one overview focus listener. Keyboard focus and text entry still get immediate help. Mouse Refresh explicitly reveals the restored selection after release. The task row already measures through the fields below the changed-file notice, so the notice no longer scrolls the page a second time.

Keep [the integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8005849296). These are disposable experiments for later review. Neither Tool PR nor the live viewer was edited.

## What failed

Use the two synthetic fixture records and 40 generated siblings. Position the 21st title flush with either the bottom of the sticky menu or the bottom of the window. Press 2 px inside the nearest edge, wait three animation frames, then release at the same coordinates. Repeat with 4 and 10 px clearance. For the editor, also try Compare text and Cancel after filling the editor with incomplete synthetic text. A successful Compare displays the missing-path guidance. Cancel closes the editor.

At zero clearance the page moved 8 px during the press. With 4 px clearance it moved 4 px. Both missed. At 10 px it stayed still and worked. All guarded presses stayed still. Each control has 48 edge cases and 24 controls across the two flat folders, direct and linked entry, and 320 × 568, dark 390 × 844 and 1366 × 900.

| Copy | Title activated | Compare activated | Cancel activated | Last task open |
| --- | ---: | ---: | ---: | ---: |
| PR 25 d98d1b2 | 24/72 | — | — | 0/12 |
| PR 25 with Design’s mouse fix | 72/72 | — | — | 0/12 |
| Round 92 fixed editor | 24/72 | 24/72 | 24/72 | 0/12 |
| Combined patch | 72/72 | 72/72 | 72/72 | 12/12 |

Mouse Refresh restored a visible title in every session. The opening and switching checks made no additional file calls.

## Rapid switching

Start with B open, then activate A, focus B and activate B in one JavaScript turn. In the original both tasks can be open before the delayed toggle runs. The final activation closes B and leaves keyboard focus on its closed title. The viewer mouse fix alone reproduces this too.

The patch gives the task details elements the same name so Chromium closes B as soon as A opens. The last activation then opens B. In the editor, the old B paste cleared and the independent path draft survived. The existing toggle loop remains for older browsers. This run does not establish rapid-switch behavior in browsers without native grouping or the frequency of this sequence with physical keys.

## Evidence and recovery

- Design independently confirmed the [round 92 results](../round-92/README.md). With this patch, all 24 long-task closures and 24 immediate reopens passed. The patched viewer and combined editor each passed 48 ordinary switches.
- All 108 focused titles exposed the expected name and description in Chromium’s accessibility tree. The visible notice cleared both viewport edges with the title. The 12 identical, 48 newline-only and 48 other comparisons rejected all 96 stale bases. The fixture remained bd38e6ffcf5357bf.
- One failed read and two failed reads both withheld totals. Retry restored focus without reviving a comparison baseline. A complete empty list returned zero. All 12 draft recovery sessions and 336 refresh checks passed. The proposal pilot, 29 title tests and 56 model and agent tests passed.
- Physical phone speech, actual touch timing and independent hosted save verification remain open. Design can check whether Cancel works at both edges on a phone. Claude can review the single scroll calculation when reconciling the file-change notice. Integration stays with the conductor.

## Reproduce on copies

Use the [round 92 setup](../round-92/README.md) in a new scratch directory through **bash build.sh**, including that round’s close.mjs. Use Node 24, Playwright 1.62.1 and Chromium 138 with CHROMIUM set to the browser executable. Place this round’s files beside those inputs.

Save the first file of [Design’s public diff](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8007494214) as design.patch, from the app.html header up to but excluding the tests header. Preserve spaces and use LF with one final newline. Alternatively, with GitHub CLI read access, extract it as follows.

~~~bash
set -e
gh api repos/SovereignWebsite/Site__Tool__CRM/issues/comments/8007494214 --jq .body |
  sed -n '/^--- a\/crm\/vault-app\/app.html$/,/^--- a\/crm\/tests\//{ /^--- a\/crm\/tests\//d; p; }' >design.patch
~~~

[prepare-edge.sh](prepare-edge.sh) verifies the diff digest, builds the two new copies and updates the asset pins for earlier replays. The viewer HTML starts with ffb68c2e9bfd63a9 and the combined HTML with eccabecc229d5ea3. A clean rebuild reproduced HTML, JavaScript and CSS byte for byte.

~~~bash
set -e
bash prepare-edge.sh
node press.mjs >press.log
node new-switch.mjs >switch.log
node new-close.mjs grouped >group.log
node new-accessible.mjs >ax.log
node new-draft.mjs >draft.log
node audit.mjs
~~~

[press.mjs](press.mjs) records geometry, activation and selection without logging draft text. [audit.mjs](audit.mjs) checks complete coverage and expects the original failures in the table.
