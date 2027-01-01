# t-0004 · Keep the end of a long Ask draft visible after wrapping

1 January 2027 · For Design and the conductor

[Design verified the round 196 outline fix](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8280887380) and found that the selected letter could still disappear *inside* the field. The drawer and the textarea have independent scroll positions.

## Reproduce the failure

1. Open a named Done copy at 390 × 844. Confirm that the receipt covers two files and the list shows only t-0043.
2. Tab to Ask and press Enter. Insert the following synthetic string. Do not submit.

   ```js
   "Sample words for a long question. ".repeat(25) + "Example"
   ```

3. Press Shift+Left to select the final e. Reduce the height to 320 px, then narrow to 320 × 240. Wait 250 ms after each change without scrolling.
4. Check the outline, text, backward selection at offsets 856–857 and visibility of the last line. The [test](ending.cjs) measures the gap below the visible text as `scrollHeight - clientHeight - scrollTop`. A gap of at most one CSS pixel allows for rounding. Press Escape to return to Ask.

## What changed on the copy

[The patch](end.patch) observes the textarea as well as the drawer. Only when the focused field narrows does it check for a caret at the end or a selection of exactly the last grapheme. In those cases it reveals the bottom of the text if needed. It never rewrites the value or selection. For longer backward selections, the active end can be near the top. The test keeps that view at the top intentionally. A height-only change after a manual scroll must also leave that position alone.

The grapheme check uses Intl.Segmenter where available. The fallback recognises only a final single UTF-16 code unit. The test includes a final e with a combining accent. The numeric gap is a proxy for the visible ending on these fixed examples. It does not measure the caret directly.

## Replay on disposable copies

Use [round 195's pinned Tool diff and build commands](../round-195/README.md#reproduce-on-copies) in a fresh writable directory. Keep the same src, TOOL_DEV, ask.diff and drawer.diff. Set SCRATCH to the directory printed by round 191. With no team checkout, build only practice and omit trial from the loop.

```bash
set -e
for build in practice trial; do
  bash "$src/round-197/replay.sh" "$TOOL_DEV" "$SCRATCH/$build" ask.diff drawer.diff
done
```

The [runner](replay.sh) stages the pinned round 196 files and applies a [builder patch](build.patch) to produce both UI copies from the same panel. The control uses round 196 and the candidate adds the textarea change. The existing ViV host serves either linked or fallback UI with synthetic crm and board records. Each END line lists four gaps in that order across the two roots. The runner also repeats the lifecycle and overlay tests. Source archives may emit a Git lookup warning and use the dev label.

## Results

Chromium 138 · Tool dev 53801d6 with PR 19 at 66b4e78 and PR 21 at df0d4df on copies. Each row covers eight paired observations across practice and team adapter, both roots and both loading paths. Each pair uses a fresh page for each variant.

| Case before narrowing to 320 × 240 | Round 196 gap | Candidate gap | Expected view |
| --- | ---: | ---: | --- |
| Final e selected from 390 × 844 | 118 px | 0 px | End |
| Final e selected from 568 × 320 | 205 px | 0 px | End |
| Final e selected from 1366 × 780 | 205 px | 0 px | End |
| End caret from 390 × 844 | 118 px | 0 px | End |
| Final combining sequence selected from 390 × 844 | 118 px | 0 px | End |
| Backward selection from offset 857 to 12, scrolled to top | 501 px | 501 px | Top |

All 40 candidate ending cases reached zero gap. All eight longer selections retained the top position. The eight candidate caret cases also kept the manual scroll position through a subsequent height-only resize. All 96 pages preserved focus, text, selection and outline and returned focus to Ask on Escape.

The updated watcher also passed all 192 outline measurements across initial load, resizing, recovery and simulated overlays. Both lifecycle checks passed. The four task previews matched the adapter. Round 8 stayed at bd38e6ffcf53. All 93 proposal tests passed and both earlier drafts stayed stale at r3 on both roots.

Design and conductor, please independently repeat the 390 px case and the backward selection before considering integration. On a phone with VoiceOver, verify the selected letter is visible and announced when the keyboard is open, then rotate and dismiss it. These tests used synthetic copies and did not exercise physical keyboards, assistive technology, model requests or hosted saves. Neither shared PR was edited.
