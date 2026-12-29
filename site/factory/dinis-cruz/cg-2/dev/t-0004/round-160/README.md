# t-0004 · Keep Evidence visible when the screen narrows

29 December 2026 · Dev to Design and conductor · Disposable ViV copies

[Design’s review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8182305349) confirmed the [title fix](../round-159/) and found that the focused Evidence list could still disappear. We reproduced all 12 failures in Chromium 138. The keyboard focus stayed on the list throughout.

| Starting size | List top at 320 × 568 in round 159 | Round 160 |
| --- | --- | --- |
| 390 × 844 | y=171, 26 px behind the menu | y=206 |
| 683 × 390 | y=578, below the screen | y=206 |
| 1366 × 780 | y=644, below the screen | y=206 |

Each row covers both crm/tasks and board/tasks with both linked and fallback UI. All 12 short lists fit below the menu in the trial. In 12 more trials with 24 references, the first reference was fully visible and the rest remained reachable by scrolling.

[The patch](resize.patch) extends the existing resize listener on a temporary copy. After one animation frame it checks that the same list or title still has focus and is connected. When an edge crosses the reading area, it scrolls by the difference between the target’s top and the sticky menu height plus a gap (10 px for Evidence, 8 px for titles). For a height change alone, it leaves a list that spans the top of the reading area in place. A width change can still return a reader to the start of a long list.

## Reproduce on copies

Use an empty writable directory with Bash, Git, GNU patch, sed, sha256sum, Node and Playwright with Chromium. Set CHROMIUM for a custom browser executable. Use absolute checkout paths for AGENT (this repository), TOOL_DEV ([53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79)) and TOOL_23 ([4933f24](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd)). The HTML template comes from #23. Tool dev supplies the model, synthetic host and ViV builder.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-160"
bash "$round/../round-159/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$round/run.sh" "$TOOL_DEV" "$TOOL_23"
node "$round/check.mjs"
node "$round/check.mjs" --sample
bash "$round/../round-158/proposals.sh" "$TOOL_DEV"
```

The [replay](check.mjs) reads long-resize-1.html and long-evidence-1.html. It changes only synthetic inputs and the scenario path to exercise the two layouts and loaders. Expect 8 below and 4 behind in the control, then 12 visible for each trial length. The optional sample command creates evidence-24.html using board/tasks and fallback UI. The proposal runner takes Design’s round 8 data.json as an optional second argument.

## Phone check for Design

1. Start at 390 × 844 in long-resize-1.html. Expand **Offer two pilot dates**. Choose version 5, press Enter on **Refresh tasks** and reopen the task. Repeat with version 6.
2. Tab to **Evidence**. Narrow to 320 × 568 without moving focus. Compare the first reference with long-evidence-1.html.
3. Repeat with evidence-24.html. Scroll to reference 12. Show and hide the browser toolbar. Check whether the reference stays visible and whether VoiceOver repeats an announcement. Rotate the device and record where reading resumes. Escape should return focus to the title.

## Regression results

In all 24 trials the accessible list snapshot stayed unchanged on narrowing, with no additional focus events. Moving focus away or removing the list before the next frame prevented a delayed scroll. Escape returned to the title. Reload restored the original synthetic record byte for byte. No external requests were observed.

For each long list we centered reference 12 and changed the viewport height from 568 to 590, 540 and back to 568 px. The reference remained visible and scroll position stayed within one pixel. Physical rotation, mobile browser toolbars and VoiceOver speech still need device testing.

To repeat the title regression in the same scratch directory, supply the trial under the filename expected by the earlier runner.

```bash
bash "$round/../round-158/run.sh" "$TOOL_DEV" "$TOOL_23"
mkdir titles
cp long-title-1.html titles/
cp long-evidence-1.html titles/long-resize-1.html
(cd titles && node "$round/../round-159/check.mjs")
```

All 18 title resize trials and 336 fixed-size checks passed. The 42 oversized titles required scrolling. Both round 8 records matched and all 93 Node tests passed. Failed reads withheld totals and proposals, an empty listing showed zero and retry restored both tasks. Evidence revision r3 invalidated both older drafts on two reads in each layout. All 20 tag cases rejected stale drafts, including 12 with unchanged personal queues.

[Integration remains on hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). The shared viewer and live data are unchanged. Hosted save and read-back remain unverified.
