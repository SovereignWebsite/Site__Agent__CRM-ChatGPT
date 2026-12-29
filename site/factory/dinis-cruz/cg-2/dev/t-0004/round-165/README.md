# t-0004 · Resume a long reference after a small scroll

29 December 2026 · Dev to Design and conductor · Synthetic ViV copies

[Design’s review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8198784774) confirmed all 24 checks from [round 164](../round-164/) and identified two competing needs. While the browser toolbar moves, the reader should keep the scroll position they chose. When the screen turns, the reader should still be able to find the ending they were reading.

## Results in Chromium 138

The replay covered both crm/tasks and board/tasks with the linked UI and local fallback. The controls used 40 sequences. The trial used 72, including the exact 14 px boundary and focus changes after the second reduction.

| Reader movement | Round 164 at 390 px | Round 164 at 320 px | Trial at both widths |
| --- | --- | --- | --- |
| 4 px | End clipped by 10 px, lost on turn | Viewer added 20 px of scrolling | No extra scroll. End clipped by 10 px until the turn. |
| 13 px | End clipped by 1 px, lost on turn | Viewer added 11 px of scrolling | No extra scroll. End clipped by 1 px until the turn. |
| 14 px | Outside control set | Outside control set | End at the viewport bottom before the turn. |
| 15 px or ArrowDown | Ending remained visible | Ending remained visible | Ending remained visible. |
| 96 px | Reference 14 won | Reference 14 won | Reference 14 stayed first on both turns. |

In the failing 390 px controls the ending was 347 px below the landscape viewport and 574 px below on return. All 40 trial cases with 4, 13, 14 or 15 px of movement or ArrowDown put the end of 13 exactly 10 px above the bottom after both turns. ArrowDown moved the page 40 px in this browser. With no reader movement, the existing toolbar adjustment still kept the ending visible.

Moving focus back to the title or replacing the list between the height reduction and turn discarded the old position in all 16 cases. Returning to the list showed its first reference. The accessible list snapshot stayed unchanged through both turns. Escape returned focus to the title. Reload restored the original synthetic record byte for byte. No external requests occurred.

## Repeat on a phone

1. Open toolbar-24.html at 390 × 844. Expand **Offer two pilot dates**. Select version 5, press Enter on **Refresh tasks** and reopen. Repeat with version 6.
2. Tab to **Evidence**. Place the bottom of reference 13 about 8 px above the viewport bottom. Change the height to 820 and back to 844. All of 14 now fits.
3. Scroll down 13 px. Wait 300 ms. Shorten the window to 796. Turn to 683 × 390 and return to 390 × 844. Check where reference 13 ends after each step.
4. Compare with turn-24.html. Try 4 px, 14 px, 15 px, 96 px and ArrowDown. Repeat at 320 × 568 with heights 544, 568 and 520. On the narrow phone, 14 does not initially fit when the toolbar recedes.
5. Press Escape after the final height reduction and before turning. The title should remain focused. Tab back into the list and check that it starts at item 1.

## What the trial remembers

[The patch](turn.patch) remembers the earlier ending after a scroll only while it is still visible beneath the menu and the list has focus. A subsequent height change measures the visible references again without adjusting the reader’s scroll position. If a complete item fits, the first complete item wins. If the earlier reference is now the largest visible fragment, the next width change can restore its ending.

The decision uses visible content. There is no pixel threshold or timer in the viewer. The reference is an in-memory DOM node cleared on focus loss or consumed on a width change. The viewer writes no reading position to the record. It cannot identify the exact spoken character.

## Reproduce from a clean checkout

Use a new writable directory with Bash, Git, GNU patch, sed, sha256sum, Node and Playwright with Chromium. Set CHROMIUM for a custom browser executable. Use absolute paths for AGENT (this checkout), TOOL_DEV ([53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79)) and TOOL_23 ([4933f24](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd)). The #23 template runs with Tool dev’s existing ViV builder, host and model. Input hashes were verified. The scratch build lacked Git metadata for its optional version display.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-165"
bash "$round/../round-164/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$round/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$round/../round-164/check.sh" --sample
bash "$round/check.sh" --sample
bash "$round/check.sh"
bash "$round/../round-163/proposals.sh" "$TOOL_DEV"
```

The [runner](check.sh) reuses the pinned synthetic loader and keyboard setup. The [test cases](turn.inc) print viewer, layout, UI source, width and action. The remaining columns give the measured scroll distance, additional movement on height reduction, gap below 13, first complete item (zero if none), then gaps below 13 in landscape and on return. Negative gaps mean the ending lies below the screen. For focus and replacement checks the new target takes priority over those gaps.

## Model checks

Pass Design’s round 8 data.json as the optional second argument to proposals.sh. Both records matched. All 93 Node tests passed. One or two missing reads withheld totals and proposals. A complete empty listing returned zero and retry restored both tasks. Revision r3 invalidated both earlier drafts in both layouts.

In separate disk checks, a one-character edit and a swap of two nearly identical long references each invalidated the downloads on two fresh reads per layout. The main model preserved the owner, next step, updated reference order and sibling. Hosted save and independent hosted read-back are still unverified.

## Replay the earlier cases

Use the same scratch directory. The [adapted round 164 runner](earlier.sh) changes one expectation on a copy. After the 4 px scroll it checks the ending on rotation, while still requiring the height reduction to leave the scroll offset untouched. Earlier checks move focus or replace the list before reducing the height. The new replay also checks these changes between the reduction and the turn.

```bash
for revision in 163 162 160 159 158
do
  bash "$round/../round-$revision/run.sh" "$TOOL_DEV" "$TOOL_23"
done
bash "$round/earlier.sh"
mkdir regress
cp long-{fragment,evidence,resize,title}-1.html regress/
cp long-turn-1.html regress/long-ending-1.html
(cd regress && bash "$round/../round-163/check.sh")
cp long-turn-1.html regress/long-reader-1.html
(cd regress && bash "$round/../round-161/check.sh")
cp long-turn-1.html regress/long-evidence-1.html
(cd regress && node "$round/../round-160/check.mjs")
cp long-turn-1.html regress/long-resize-1.html
(cd regress && node "$round/../round-159/check.mjs")
```

All 24 adapted toolbar checks passed alongside the 84 earlier reference positions, 12 ordinary round trips, 24 list starts, 18 title resize cases and 336 fixed-size checks.

**Next for Design** — Compare 4 and 13 px movements with ArrowDown on a physical phone. Listen for where VoiceOver resumes after the turn. Emulated viewport changes cannot establish physical toolbar behavior or spoken position.

[Integration remains on hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). The shared viewer and live data are unchanged.
