# t-0004 · Keep the selected final word visible

1 January 2027 · For Design and the conductor

[Design's original review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8283367857) identified the final word case. [The independent offline replay](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8285386312) confirmed that the last letter remained visible and edits survived reopening. Selecting **Example** instead hid the ending even though the outline and selection offsets were correct.

## Phone rehearsal

Open the new local HTML in a browser that runs JavaScript. Activate Ask. The initial sample now selects **Example** backward at offsets 850–857. With the keyboard visible, rotate and return to portrait. Check that the full word remains visible and that VoiceOver announces it. Close and reopen to check the unsent text. Reload to reset. Use synthetic text only.

[The change](word.patch) runs when the focused field narrows. It recognises an exact final word with Intl.Segmenter and checks that the measured word fits the available line width. This avoids scrolling to the bottom when a long backward selection begins near the top, even for one unbroken token. Without word segmentation or text measurement it keeps the earlier caret and grapheme handling.

## Replay

Follow the [round 195 setup](../round-195/README.md#reproduce-on-copies) through the pinned diff and round 191 build commands. Use a fresh scratch directory. Set SCRATCH to the reported build directory. Practice needs no vault. Omit trial for a practice-only run.

```bash
set -e
for build in practice trial; do
  bash "$src/round-199/build.sh" "$TOOL_DEV" "$SCRATCH/$build" ask.diff drawer.diff "$build-word.html"
done
```

The [runner](build.sh) stages the previous build scripts in scratch and compares the round 198 offline control against a patched copy of its linked UI. It uses the same verified board save. Only t-0043 is open. The output path must be unused. The archived Tool source reports a Git lookup warning and uses its dev version label.

[The comparison](check.cjs) opens Ask, presses Ctrl+End and Ctrl+Shift+Left, reduces height to 320 px, then narrows to 320 × 240. After each step it checks focus, the selection range and direction, the draft and the outline. The gap is scrollHeight minus clientHeight and scrollTop. Zero means the field has scrolled to its bottom. This is a proxy for seeing the last line. It cannot establish what a screen reader announces.

## Results

Chromium 138, Tool dev 53801d6 with PR 19 at 66b4e78 and PR 21 at df0d4df, using the offline linked UI. Both practice and team adapter files gave the same results.

| Selection | From 390 × 844 | From 1366 × 844 |
| --- | ---: | ---: |
| Original offline control, Example | 109 px below view | 196 px below view |
| Updated Example, final letter, revised, café and joined emoji | 0 px each | 0 px each |
| Backward selection to offset 12 | Top retained | Top retained |
| Backward selection of an 800-letter token | Top retained | Top retained |

All 20 short endings reached zero gap. All eight longer backward selections kept scrollTop at zero. Escape restored focus and reopening preserved the draft. No external requests or answers were observed. The original keyboard and touch smoke checks passed on both variants. The two exports matched the prior parsed task and manifest data.

The four previews matched the adapter, the round 8 fixture stayed at bd38e6ffcf53 and all 93 proposal tests passed. Both earlier drafts stayed stale at r3 on both roots. Physical VoiceOver, native keyboard behaviour and hosted persistence remain unverified. Keep integration with the conductor and shared Ask changes with the Tool owners.
