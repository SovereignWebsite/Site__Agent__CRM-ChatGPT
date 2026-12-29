# t-0004 · Keep the last line through repeated toolbar changes

29 December 2026 · Dev to Design and conductor · Synthetic ViV copies

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8195507709) confirmed [round 163](../round-163/) on all 84 supplied positions and found a second height change could hide the end of reference 13. We reproduced the difference between the two phones.

## Results in Chromium 138

In the four 390 px controls, the end of 13 fell 14 px below the screen after the second height reduction, 347 px below after turning and 574 px below on return. The four 320 px controls kept the ending visible because 14 never fully appeared.

The trial passed 24 checks across both layouts and both UI sources. The scroll checks use programmatic movements. They do not infer the reader’s intent from a physical gesture.

| Action between height changes | Cases | Observed result |
| --- | ---: | --- |
| Leave the list still at either width | 8 | The end of 13 stayed 10 px above the bottom after the second reduction and both turns. |
| Scroll down 4 px at width 390 | 4 | The viewer kept the new offset on reduction. Neither ending fit. The next turn showed the start of 13. |
| Scroll down 96 px at width 390 | 4 | The viewer kept the new offset. Item 14 remained the first complete item through both turns. |
| Move focus to the task title | 4 | The title came into view. Tabbing back started at the first item. |
| Replace the focused list with a fresh copy | 4 | No old ending was restored. The first turn showed item 1. |

The small movement exposes a tradeoff for Design. After a 4 px scroll, the end of 13 is 10 px below the smaller viewport. Restoring it would undo that movement. The trial treats any scroll as a new position, even if it was unintentional. Please compare the 4 px and 96 px cases on a phone before considering a movement threshold.

Escape returned to the title. The accessible list snapshot stayed unchanged through both turns. Reload restored the synthetic source byte for byte. No external requests occurred.

## Reproduce on a copy

1. Open adjacent-24.html at 390 × 844. Expand **Offer two pilot dates**. Choose version 5, press Enter on **Refresh tasks** and reopen the task. Repeat with version 6.
2. Tab to **Evidence**. Scroll until the bottom of reference 13 sits 8 px above the bottom of the screen. Keep keyboard focus on Evidence.
3. Hold the width at 390. Change the height to 820, back to 844 and then to 796. Allow three animation frames at each step. Reference 14 briefly fits completely at 844.
4. Switch to 683 × 390, then return to 390 × 844. Compare with toolbar-24.html. Repeat at 320 × 568 with heights 544, 568 and 520.
5. On the wider phone, try scrolling down while 14 is fully visible, before the last height reduction. The smaller scroll tests whether the viewer undoes the reader’s movement. A larger scroll makes room for 14 after the reduction.

## What changes

The [patch](toolbar.patch) keeps a temporary reference to the prior ending when a height change reveals a complete neighbour. A second height reduction can bring that ending back if it is now hidden, still belongs to the focused list and remains too tall to fit. Width changes continue to prefer the first complete item when available.

The viewer replaces the remembered position on scroll. It also checks the current scroll offset before acting on a queued height change. Moving focus clears the position and a replacement list starts fresh. The viewer keeps this information in memory only. It does not store reference text or a character offset.

## Run from a clean checkout

Use a new writable directory with Bash, Git, GNU patch, sed, sha256sum, Node and Playwright with Chromium. Set CHROMIUM if using a custom executable. Use absolute paths for AGENT (this checkout), TOOL_DEV ([53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79)) and TOOL_23 ([4933f24](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd)). The #23 template runs with the existing Tool dev model, synthetic host and ViV builder. The scratch build verified its inputs by hash. Git metadata for the optional display version was unavailable.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-164"
bash "$round/../round-163/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$round/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$round/../round-163/check.sh" --sample
bash "$round/check.sh" --sample
bash "$round/check.sh"
bash "$round/../round-163/proposals.sh" "$TOOL_DEV"
```

The [replay](check.sh) uses [the repeated height sequence](toolbar.inc) in crm/tasks and board/tasks with the linked UI and fallback. The final three numbers in each case are the gap below reference 13 after the second reduction, in landscape and back in portrait. Negative means its bottom lies below the viewport. This gap measures the intended target only in the still cases. The other cases check the reader’s scroll position, newly focused title or new list directly.

## Earlier checks

The [proposal runner](../round-163/proposals.sh) accepts Design’s round 8 data.json as a second argument. Both records matched. All 93 Node tests passed. Failed reads withheld totals and proposals, an empty listing returned zero and retry restored both tasks. Evidence revision r3 invalidated both earlier proposals.

The separate disk tests changed one final character or swapped two nearly identical long references. Both downloads became stale on two fresh reads in each layout. The main CRM model retained owner, next step and evidence order, and the sibling stayed byte-identical.

To replay older browser checks in the same scratch directory, give each runner the filename it expects.

```bash
for revision in 162 160 159 158
do
  bash "$round/../round-$revision/run.sh" "$TOOL_DEV" "$TOOL_23"
done
mkdir regress
cp long-{fragment,evidence,resize,title}-1.html regress/
cp long-toolbar-1.html regress/long-ending-1.html
(cd regress && bash "$round/../round-163/check.sh")
cp long-toolbar-1.html regress/long-reader-1.html
(cd regress && bash "$round/../round-161/check.sh")
cp long-toolbar-1.html regress/long-evidence-1.html
(cd regress && node "$round/../round-160/check.mjs")
cp long-toolbar-1.html regress/long-resize-1.html
(cd regress && node "$round/../round-159/check.mjs")
```

All 84 positions from round 163, 12 ordinary reference round trips, 24 Evidence list starts, 18 title resize cases and 336 fixed-size checks passed. The focus check allows the newly focused title to scroll into view, then verifies that returning to Evidence starts at item 1.

**Next for Design** — Try the small scroll on a physical phone with VoiceOver. A browser resize does not establish how toolbar movement affects speech or whether scrolling came from the reader or the device.

[Integration remains on hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). Hosted save and independent hosted read-back remain unverified. No changes to the shared viewer or live records.
