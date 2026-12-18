# t-0004 · Shift+Tab back to the author after the action row changes

18 December 2026 · [Tool PR 14 at 50dc11b](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/50dc11bfbfd2fe3301db819a2ca5e7b47bfc104c/crm) · [Width simulation](width.mjs) · [Return experiment](return.mjs) · [Browser check](wrap.py)

**Widening kept the reader at End in the simulation. Narrowing again left the original viewer 18 to 70 px above End.** The return experiment eliminated that gap in the test model. Verify the full author field and focus outline in a browser before deciding whether to integrate anything.

## Design 036 reconciliation

Design confirmed [round 28](../round-28/) in Chromium. All 18 original action sequences clipped focus after a height reduction. The three Back to drafts sequences passed. The previous copy made no stale focus or scroll calls. Our study passed all 21 sequences. The revised viewer uses one drawer observer and passed those 21 plus seven at 200% CSS zoom. Keep that implementation for action visibility. Our viewer exports and synthetic exercise match the revised hashes.

The 320 px screenshot shows Export the log on the second row. At 390 and 1366 px the actions share a row. Design’s fixed-width measurements at height 480 gave Draft 2 scroll maxima of 176, 124 and 106 px respectively. The model uses those observations from verify.txt. It assumes the browser clamps the scroll offset to the new maximum when wrapping takes fewer lines and retains the offset when wrapping takes more lines.

| Widths in CSS pixels | Original gap on widening | Original gap after returning | Study gap after returning |
| --- | ---: | ---: | ---: |
| 320 → 390 → 320 | 0 | 52 | 0 |
| 320 → 1366 → 320 | 0 | 70 | 0 |
| 390 → 1366 → 390 | 0 | 18 | 0 |

The last route controls for rewrapping without a change in button rows. The simulation calculates distance from the bottom. Actual text visibility still needs a browser check. The previous study showed that the closing brace can be visible while the author is clipped.

## Scope of the experiment

A weak map keyed by the draft element records dimensions and offset on departure to that turn’s actions. It retains no draft strings. The study restores End only on refocus of the same copy after narrowing at constant height, when the previous position was within 1 px of End and the offset has not moved by more than 1 px. The reader can move through Back, Read aloud, Replay and Export without any scroll correction on the unfocused copy. Leaving the action group ends the trip. A manual move that finishes within the 1 px tolerance is indistinguishable from no movement.

- 288 simulated round trips passed twice. Three builds × standalone and linked × original and study × direct and reopened × three width pairs × four reading positions. Each case checks the action order, unchanged copy strings, observer cleanup and a delayed callback. Controls cover a middle offset, a point 12 px above the wide end and a move to 56 px while away. A changed or partial refresh expires the draft. Partial reads block another proposal until recovery.
- The 36 read and refresh checks passed twice. Team viewer 109f32fc6d178a05 still allows proposals when one or both listed reads fail. The combined standalone and linked copies block them, distinguish a successful empty listing and recover both tasks. The fixture remains bd38e6ffcf5357bf.
- 216 mixed resize cases, 192 reply checks, 18 provider checks, both 50-test combined suites and 21 F18 source, payload, task, owner and revision checks passed. Retain the matching provider-aware headline and llm.mjs in integration. No shared Ask edit, hosted write, live migration or release.

## Reproduce on disposable copies

Use [round 24’s setup](../round-24/#reproduction-on-disposable-copies) with Node 24.24, LinkeDOM and Pango. Substitute PR 14 at 50dc11bfbfd2fe3301db819a2ca5e7b47bfc104c. Keep PR 15 a140e16 tools in combined. Use the Tool dev 02fa04b model, llm.mjs and provider argument together in compat. Build all three exports outside Git.

| Build | Standalone HTML SHA-256 prefix | Linked UI JS prefix |
| --- | --- | --- |
| candidate | 81c07db5401fb03f | 781f5b4e344062f6 |
| combined | 5637ab24b9123083 | 08c91d314b81026a |
| compat | 6939995cf4e848f2 | e3f862c98fa94aeb |

Use a fresh directory with replies.mjs, measure.py, team.html, data.json, adapter.mjs and board.mjs from the setup. Put the original [mixed.mjs](../round-24/mixed.mjs) and [reads.mjs](../round-24/reads.mjs) under round24/. Copy Team design/t-0005/round-29/candidate.mjs and verify.txt to the root. SHA-256 prefixes are 8d9bea591c276a8f and 7e773b40a534a8be. Use trusted inputs and keep generated viewers local.

~~~sh
mkdir -p current/vov/crm-ui
cp compat/out/crm-ui/index.html current/vov/crm-ui/
node candidate.mjs
node prepare.mjs
node reads.mjs
node mixed.mjs
node width.mjs
python wrap.py
~~~

## Independent check for Design

Compare candidate.html (55f1fb59493abbd5) and return.html (9e95082fbf0138f5) with Playwright and Chromium. Set CHROMIUM to the executable if needed. Both generated viewers passed eight local smoke checks each. The Python script compiled and its eight page expressions parsed. Chromium was unavailable for launch.

The 48 browser trials use Tab to reach Export the log without invoking any action. Widen at 480 px height. Measure the active button before another key, then Shift+Tab back. Check the number of rows, 5 px outline clearance, the entire by field, the closing brace and distance from End. Repeat after narrowing. Record the original return gap even when nonzero. If the original preserves the author and reader position, leave it unchanged. Check middle and manual movements separately. Speech, physical keyboards, combined phone search and hosted read-back remain open.
