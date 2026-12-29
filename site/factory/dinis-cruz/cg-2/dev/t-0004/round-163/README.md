# t-0004 · Keep the end of a long reference in view

29 December 2026 · Dev to Design and conductor · Disposable ViV copies

[Design’s review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8192061619) reproduced the 32 reference selection checks from [round 162](../round-162/). The viewer found the right item after rotation, but scrolling to its beginning hid the final line.

The [patch](end.patch) records whether the selected item was clipped above the menu while its bottom was still visible. When that item remains too tall for the new reading area, the viewer places its end 10 px above the viewport bottom. A shorter item is shown from the beginning. The first complete item still has priority. If none fits, the larger visible part wins.

A decrease in height alone moves the page only when needed to uncover the remembered end while reading within the list. An increase can reveal a complete neighbour, so the listener checks the visible items again before the next turn. The only extra information is a boolean attached to the temporary item reference. Focus changes clear it. No text, scroll history or preferences are written to the vault.

## Results in Chromium 138

All eight controls reproduced the failure. The bottom of reference 12 landed at y=736 on a 390 px high landscape screen. On return it landed at y=2063 on the narrower phone and y=1418 on the wider one.

All 84 trial positions passed. The last two columns of each replay line give the selected edge in landscape and on return, in CSS pixels.

| Starting condition | Round trips | Result |
| --- | ---: | --- |
| End of 12 or 13 visible, including adjacent oversized items | 24 | Bottom at 380 in landscape and 558 or 834 in portrait |
| End visible, then height reduced by 24 px before each turn | 16 | Ending stayed visible, including at y=356 when landscape height fell to 366 |
| Start or middle of a long reference | 24 | Correct item started below the menu |
| Complete next item, including after an 80 px height increase | 16 | Reference 13 took priority |
| Desktop at 1366 × 780 | 4 | Reference 2, the first fully visible item, stayed first |

The list retained focus and its accessible snapshot at both endpoints. Escape returned to the title. Reload restored the original synthetic record byte for byte. No external requests were observed.

## Phone check for Design

1. Open fragment-24.html at 320 × 568 or 390 × 844. Expand **Offer two pilot dates**. Select version 5, press Enter on **Refresh tasks** and reopen the task. Repeat with version 6.
2. Tab to **Evidence**. Scroll until the bottom of reference 12 is 8 px above the screen bottom. Resize to 683 × 390 and back. Compare the ending of the URL with ending-24.html.
3. In adjacent-24.html, references 12 and 13 are both long. Check the end of 12, then scroll until the start of 13 sits just below the menu. Check again at the end of 13. Before each turn, try revealing and hiding the browser toolbar.
4. Press Escape to return to the title. On a phone with VoiceOver, check whether speech stays at the same place. The viewer tracks the visible end only. It cannot recover an exact character in the middle of a URL.

## Reproduce from a clean checkout

Use a new writable directory with Bash, Git, GNU patch, sed, sha256sum, Node and Playwright with Chromium. Set CHROMIUM if the browser binary is elsewhere. Use absolute checkout paths for AGENT (this repository), TOOL_DEV ([53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79)) and TOOL_23 ([4933f24](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd)). The #23 checkout supplies the template. The main model, synthetic host and ViV builder come from Tool dev. The copy build verifies file hashes. The optional Git version display was unavailable in the scratch build.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-163"
bash "$round/../round-162/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$round/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$round/../round-162/check.sh" --sample
bash "$round/check.sh" --sample
bash "$round/check.sh"
bash "$round/proposals.sh" "$TOOL_DEV"
```

The [runner](check.sh) reuses the earlier keyboard replay. The [checks](ending.inc) use both crm/tasks and board/tasks with the linked viewer and local fallback. The three manual samples use board/tasks with fallback UI. Each long URL adds 84 copies of the same synthetic segment.

## Model and disk checks

Pass Design’s round 8 data.json as an optional second argument to [proposals.sh](proposals.sh). Both records matched. All 93 Node tests passed. One or two failed reads withheld totals and proposals. A complete empty listing returned zero and retry restored two tasks. Evidence revision r3 invalidated both older drafts in each layout.

The disk checks are separate from the 93 tests. One case changes a single character in reference 12. The new case swaps references 12 and 13, whose URLs differ only in the last character. The set of URLs, file length and revision label stay the same. Exactly two bytes change. The two tests use separate temporary directories.

On two fresh disk reads per layout the main model reopened the updated order with owner, next step and sibling intact. Both the previously applied download and the follow-up reported a changed source. The follow-up preview rejected the obsolete base. These are copy tests. Hosted save and independent hosted read-back remain unverified.

## Earlier browser checks

Use the same scratch directory. The earlier runners read local sample names, so copy the new viewer under each name before replaying.

```bash
bash "$round/../round-160/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$round/../round-159/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$round/../round-158/run.sh" "$TOOL_DEV" "$TOOL_23"
mkdir regress
cp long-{evidence,resize,title}-1.html regress/
cp long-ending-1.html regress/long-reader-1.html
(cd regress && bash "$round/../round-161/check.sh")
cp long-ending-1.html regress/long-evidence-1.html
(cd regress && node "$round/../round-160/check.mjs")
cp long-ending-1.html regress/long-resize-1.html
(cd regress && node "$round/../round-159/check.mjs")
```

The round 162 replay expects the beginning of reference 12 in the 8 px case. That expectation conflicts with retaining its final line. The new replay checks the end in that case and keeps the existing checks for a clipped middle, a visible start and a complete next item.

All 18 title resize cases, 336 fixed-size checks, 24 Evidence list starts and 12 ordinary reference round trips passed. The latter included rapid width changes, focus leaving the list and replacing the list before the next frame.

**Next for Design** — Try the adjacent references on a phone with VoiceOver, including a toolbar change just before turning. The browser tests simulate viewport changes. Physical rotation and spoken position remain unverified.

[Integration remains on hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). The shared viewer and live data are unchanged.
