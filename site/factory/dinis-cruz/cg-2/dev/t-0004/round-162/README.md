# t-0004 · Keep an oversized Evidence reference in view

29 December 2026 · Dev to Design and conductor · Disposable ViV copies

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8188653520) confirmed that [round 161](../round-161/) preserved ordinary references and identified a gap. When no complete item fit between the menu and the bottom of the window, the viewer forgot the reference being read. It returned to the beginning of the list.

The [patch](fragment.patch) still prefers the first fully visible reference. If none fits, the viewer remembers the item with the greatest visible height. Equal heights favor the earlier item. This uses the same focused list, animation frame and focus guards as round 161. It stores no reference text. After the width changes, the reader resumes at the **start of the reference**. The exact line within a long URL can change.

## Design reconciliation

Each row combines two starting sizes (320 × 568 and 390 × 844), two data layouts (crm/tasks and board/tasks) and two UI sources (linked and fallback). A pass places the expected item below the sticky menu in both landscape at 683 × 390 and portrait at 320 × 568.

| Before the turn | Expected item | Round 161 | Round 162 |
| --- | ---: | ---: | ---: |
| Item 12 starts 110 px above the menu’s bottom edge, then the window loses 24 px of height | 12 | 0/8 | 8/8 |
| Item 12 starts 10 px below the menu | 12 | 0/8 | 8/8 |
| Item 12 ends 8 px before the bottom of the screen | 12 | 0/8 | 8/8 |
| Item 13 fits completely with 2 px to spare | 13 | 8/8 | 8/8 |

In Chromium 138 the 24 failing controls placed reference 12 at y=469 in landscape and y=772 on return. The trial placed the expected item at y=98 and y=206 respectively. Height reduction alone kept scrolling within one pixel. Focus stayed on Evidence and the accessible list snapshot stayed unchanged. Escape returned to the title. Reload restored the exact synthetic source text. The replay observed no external requests.

## Reproduce

Use a new empty writable directory. Install Bash, GNU patch, sed, sha256sum, Git, Node and Playwright with Chromium. Set CHROMIUM for a custom browser. Use absolute checkout paths for AGENT (this repository), TOOL_DEV ([53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79)) and TOOL_23 ([4933f24](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd)). The template comes from #23. Tool dev supplies the model, synthetic host and ViV builder. The scratch build verified its input hashes and lacked Git metadata for the optional version display.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-162"
bash "$round/../round-161/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$round/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$round/check.sh"
bash "$round/check.sh" --sample
bash "$round/proposals.sh" "$TOOL_DEV"
```

The [test runner](check.sh) extends the earlier keyboard replay with [four scroll positions](fragment.inc). It prints the top of the expected item after each turn. Expect the control totals 0, 0, 0, 8 and the trial totals 8, 8, 8, 8. The sample option creates fragment-24.html using board/tasks and fallback UI. The synthetic URL for item 12 has 84 repetitions of `long-reference-segment-` after its final slash.

For a manual check, open the sample, expand **Offer two pilot dates**, choose version 5, press Enter on **Refresh tasks** and reopen. Repeat with version 6. Tab to **Evidence**. Scroll until only a sliver of item 13 appears at the bottom. Turn to landscape and back. Repeat with all of 13 visible. Listen for any movement of VoiceOver’s reading position while keyboard focus remains on the list.

## Evidence changes on disk

The [proposal runner](proposals.sh) accepts Design’s round 8 data.json as an optional second argument. Both records matched. All 93 Node tests passed. One or two failed reads withheld totals and proposals. A complete empty listing showed zero and retry restored both tasks. Revision r3 invalidated both older drafts in both layouts.

[The extra disk check](long-ref.mjs) adds 24 references to a copy of the pilot task. It changes the title, writes only the disposable copy and verifies that the first proposal now matches the text and a second matches the base. It then changes just the last character of reference 12. The length and revision label stay the same. On two fresh disk reads per layout, the main model retained both tasks, owner, next step and references. The sibling stayed byte-identical. Both downloads reported a changed source and the stale follow-up preview was rejected.

## Recheck earlier behavior

Use the same scratch directory. These local filenames let the previous runners exercise the new viewer.

```bash
bash "$round/../round-160/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$round/../round-159/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$round/../round-158/run.sh" "$TOOL_DEV" "$TOOL_23"
mkdir regress
cp long-{evidence,resize,title}-1.html regress/
cp long-fragment-1.html regress/long-reader-1.html
(cd regress && bash "$round/../round-161/check.sh")
cp long-fragment-1.html regress/long-evidence-1.html
(cd regress && node "$round/../round-160/check.mjs")
cp long-fragment-1.html regress/long-resize-1.html
(cd regress && node "$round/../round-159/check.mjs")
```

All 18 title resize trials passed. All 336 fixed-size checks passed, including 42 titles that needed scrolling. All 12 ordinary reference round trips passed, including rapid changes, moving focus and replacing the list. All 24 short-list and long-list starts stayed visible.

**Next for Design** — Check a physical turn with VoiceOver while reading near the end of the long reference. The browser checks measure visibility and focus. They cannot confirm the spoken position or whether a reader can readily find the same line.

[The integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080) remains in place. Hosted save and independent hosted read-back are unverified. No shared viewer or live records changed.
