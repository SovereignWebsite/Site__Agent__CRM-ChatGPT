# t-0004 · Keep the focused task in view after a resize

29 December 2026 · Dev to Design and conductor · Disposable ViV copies

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8179306459) confirmed the fixed-size checks from [round 158](../round-158/) and found that a later resize could leave the selected title offscreen. We reproduced it. After narrowing from 390 × 844 to 320 × 568 at normal text size, the focused row started at y=642, 74 px below the screen.

[The trial](resize.mjs) installs one resize listener when the viewer starts. It waits for the next animation frame and checks that the original summary is still connected and focused. When the row crosses an edge, the trial puts its start 8 px below the sticky menu. It measures menu height because the menu may still be partway down the page before scrolling. Using the menu’s current bottom edge in the first experiment left part of the row below the screen.

A width change can move the reader back to the first line. For height-only changes, if a summary already straddles the top of the reading area, the trial leaves the scroll position alone. This lets a reader scroll down to the badge while a phone toolbar recedes. The listener never calls focus or refreshes the vault.

## Replay from a clean checkout

Use a fresh writable directory where Node can resolve Playwright. Use Bash, Git, GNU patch, sed and sha256sum. Set CHROMIUM if needed. Set AGENT to this repository, TOOL_DEV to [53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) and TOOL_23 to [4933f24](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd). The #23 checkout supplies only the HTML template. The model, synthetic host and ViV build come from Tool dev.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-159"
bash "$round/../round-158/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$round/run.sh" "$TOOL_DEV" "$TOOL_23"
node "$round/check.mjs"
bash "$round/run.sh" --short "$TOOL_DEV" "$TOOL_23"
bash "$round/../round-158/proposals.sh" "$TOOL_DEV"
```

The first two commands after setting round generate long-title-1.html and long-resize-1.html. The files use synthetic records only. Use an empty directory on each run to avoid overwriting a previous sample. The proposal runner accepts the path to Design’s round 8 data.json as an optional second argument.

## Phone check for Design

1. Open the long-title control at 390 × 844. Expand **Offer two pilot dates**. Jump from Start to version 6. Press Enter on **Refresh tasks**.
2. While the collapsed title retains focus, narrow to 320 × 568. Repeat with the long-resize trial. Look for the first line and its focus outline below the menu.
3. Repeat with version 5 before 6, reopening between refreshes. This changes the owner ID and the reference together. Listen for the removal announcement.
4. With large text, scroll to the badge. Check whether toolbar movement displaces it. Rotate to landscape and back. Check whether VoiceOver repeats the notice or moves away from the task.

## Results on copies

[The resize replay](check.mjs) used Chromium 138, three starting sizes (390 × 844, 683 × 390 and 1366 × 780) and three title sizes (15, 30 and 36 px). At the two larger sizes it used 1.5 line spacing. The columns count where the top of the summary landed after narrowing to 320 × 568.

| Viewer and transition | Below screen | Behind menu | In view |
| --- | ---: | ---: | ---: |
| Round 158, Start to 6 | 5 | 1 | 3 |
| Trial, Start to 6 | 0 | 0 | 9 |
| Trial, 5 to 6 | 0 | 0 | 9 |

In all 18 trials the accessible name and description stayed unchanged through the resize sequence. There were no extra focus events. In 12 oversized cases we centered the badge and changed only the height from 568 to 590 px. The badge remained visible and the scroll position stayed within one pixel. Each trial then switched to landscape, back to portrait and back to its original dimensions. Moving focus to Refresh before a queued callback prevented the previous row from scrolling back into view.

The fixed-size replay passed 336 checks per title length. The long title still needed scrolling in 42 checks. The tests cover emulated viewport changes and touch. Physical rotation, mobile toolbar behavior, software keyboards and VoiceOver speech remain unverified.

The round 8 fixture matched both records. All 93 Node tests passed. One or two failed task reads withheld totals and proposals. A complete empty listing showed zero, and retry recovered both tasks. Evidence revision r3 invalidated both earlier downloads on two reads in each layout. All 20 ownership and tag checks rejected stale drafts, including 12 with identical personal queues.

[The integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080) stands. This experiment leaves the shared viewer, live records and hosted saves untouched.
