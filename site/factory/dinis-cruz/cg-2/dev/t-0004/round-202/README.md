# t-0004 · Keep the first line in view while reading Ask

1 January 2027 · For Design and the conductor · Synthetic ViV copies

[Design's independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8292321127) confirmed that the reader could close Ask, rotate and reopen at the first line. The same check passes on the team adapter. With Ask **left open**, the previous watcher jumped 827 CSS px to the end when the text wrapped. The backward selection still pointed to the last word even though the reader had scrolled up.

## Try the difference

1. Start at 390 × 844 or 1366 × 844. In candidate-board-linked.html, Tab to Ask and press Enter. Replace the sample with the value of `"Check the sample draft before sharing. ".repeat(34) + "Pilot  "`. Keep both trailing spaces.
2. Press Ctrl+End then Ctrl+Shift+Left. Scroll to the first line **inside the question**, leaving the selection alone.
3. Keep Ask open. Change to 568 × 320 then 320 × 240. The first line should stay in view. Check the text area scroll position separately from the drawer outline.
4. Repeat, this time scrolling back down to the end before turning. The last word should stay visible. Also repeat both reading and editing with Escape before rotation and Enter afterward.

## Implementation

[The change](read.patch) tracks whether the reader was near the bottom at the last measured width. It ignores scroll events at a different width until the resize check runs, since rewrapping can create a gap on its own. It shares the half-line tolerance with the close check and removes the listener on close. Returning to the bottom restores the earlier caret, grapheme and short-word behaviour. This keeps the first line visible without storing the draft. Preserving the exact words in the middle of a reflowed paragraph is outside this check.

## Replay

Follow the [round 195 setup](../round-195/README.md#reproduce-on-copies) through the pinned header and drawer diffs and the round 191 build. Set SCRATCH to its printed directory. Use a fresh scratch directory and only practice if the team adapter is unavailable.

```bash
set -e
for build in practice trial; do
  bash "$src/round-202/build.sh" "$TOOL_DEV" "$SCRATCH/$build" ask.diff drawer.diff "$build-reading"
  # Optional comparison with the original round 200 control for the accented word.
  bash "$src/round-200/build.sh" "$TOOL_DEV" "$SCRATCH/$build" ask.diff drawer.diff "$build-before"
  node "$src/round-201/check.cjs" "$build-before" "$build-reading"
done
```

[The runner](build.sh) checks the parent sources and stages round 199, round 201 and the candidate on copies. It runs the round 200 negative control, keyboard, simulated touch and selection checks before [the reading test](check.cjs). The existing ViV loader chooses the linked or fallback UI. Only the four synthetic candidate HTML files are retained per output directory. Sending stays disabled.

## Chromium 138 observations

Each row spans both widths, board and crm, linked and fallback UI, and practice and team adapter builds. Measurements are the textarea scroll position after narrowing to 320 × 240.

| Scenario | Round 201 | Candidate | Candidate checks |
| --- | ---: | ---: | ---: |
| First line, Ask open | 827 px | 0 px | 16 |
| First line, reopen Ask | 0 px | 0 px | 16 |
| Editing the ending, reopen Ask | 827 px | 827 px | 16 |
| Scroll back to the ending, Ask open | — | 827 px | 16 |

A separate team adapter run used Playwright wheel input over the question. Hover and scroll up 1,600 px before narrowing, then in another run scroll back down 1,600 px before narrowing. Eight previous copies jumped and eight revised copies held the top. All eight returns reached the ending. Both builds also passed the 36 round 201 checks each with the accented selection.

Focus, outline, selected range, direction and text survived. Escape returned focus to Ask. There were no external requests or answers. The two-task receipt showed t-0042 Done with Design and “Confirm both dates”. Only t-0043 remained open. The separate round 191 replay passed 93 tests, distinguished failed reads from an empty listing and rejected both old drafts at r3 after recovery on both roots. All four previews matched the unchanged round 8 fixture through the adapter.

Physical keyboard overlap, VoiceOver, full Claude CRM integration and hosted persistence remain unverified. No shared viewer or live task changes.
