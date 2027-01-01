# t-0004 · Keep the selected word and trailing spaces visible

1 January 2027 · Design and conductor · disposable ViV copies

[Design's review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8287810320) confirmed round 199 for a word alone. The same keyboard shortcut can also select the space after a word. Looking up the segment at the last character then returns whitespace. [The change](space.patch) looks up the segment at the selection start and requires one complete word followed only by ordinary spaces (U+0020). The width check includes every selected space. The previous caret and grapheme rules remain available without word segmentation or canvas measurement.

## Reproduce

Follow [round 195](../round-195/README.md#reproduce-on-copies) through the two diff commands and the round 191 build. Set SCRATCH to its printed directory. Use a fresh output directory for each run. Without a team checkout use practice alone.

```bash
set -e
for build in practice trial; do
  bash "$src/round-200/build.sh" "$TOOL_DEV" "$SCRATCH/$build" ask.diff drawer.diff "$build-out"
done
```

[The build](build.sh) uses the existing Tool dev ViV host, loader and model, header #19 and drawer #21. It stages two versions of the watcher and tests both against identical synthetic data. Only the candidate HTML files are retained. The model verifies the named Done copy with two task files, t-0042 Done, Design and “Confirm both dates”. Only t-0043 remains open.

[The keyboard replay](check.cjs) opens Ask with Tab and Enter. Replace the text with the value of `"Sample words for a long question. ".repeat(30) + "Example "`. Press Ctrl+End then Ctrl+Shift+Left. Narrow directly to 320 × 240 and wait 250 ms. Inspect the backward selection [1020, 1028] and the gap in CSS pixels from the bottom of the text area, calculated as `scrollHeight - clientHeight - scrollTop`. Replacing the sample matters. Leaving the prefilled text in place produced smaller control gaps of 130 and 217 px.

## Results on Chromium 138

Each row covers practice and the team adapter, both crm and board roots, and both linked and fallback UI. All 16 controls reproduced the review and all 16 candidates kept the ending visible.

| Start | Round 199 gap | Candidate gap | Pairs |
| --- | ---: | ---: | ---: |
| 390 × 844 | 139 px | 0 px | 8 |
| 1366 × 844 | 226 px | 0 px | 8 |

On linked board at 390 px, Example without a space and café with three spaces also ended at zero. Two words, a newline, a tab, 150 trailing spaces, a selection from offset 12 and an 800-character token all retained scroll position zero at the top. Both builds preserved focus, outline, range and text. Escape returned focus to Ask. Reopening retained the draft. No answers or external requests occurred.

The [round 191 replay](../round-191/README.md) passed 93 tests. Both roots distinguished failed reads from an empty listing, recovered and rejected both earlier drafts at r3. All four previews matched the adapter. The round 8 fixture digest stayed unchanged.

## Phone check

Open candidate-board-linked.html locally, activate Ask and rotate with the keyboard showing. The sample selects Example and the space. Return to portrait, close and reopen, then reload to reset. The offline file disables sending. Keyboard and simulated touch passed the four viewport steps. A physical keyboard overlay, VoiceOver announcements, full Claude integration and hosted persistence remain unverified. Integration stays with the conductor and the main CRM owner.
