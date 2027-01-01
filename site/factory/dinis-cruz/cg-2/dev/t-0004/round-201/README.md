# t-0004 · Reopen Ask after turning the phone

1 January 2027 · Disposable ViV experiment for Design and the conductor

[Design's independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8290123367) passed with Ask open. That result holds on both practice and the team adapter. **Closing Ask before rotating** exposed a different problem. The question still had focus and the correct selection when reopened. The selected ending was below the visible part of the text area.

## Reproduce on copies

Use the [round 195 setup](../round-195/README.md#reproduce-on-copies) through the pinned diffs and round 191 build. Use a fresh scratch directory, setting SCRATCH to the printed build directory. Use just practice without the team checkout.

```bash
set -e
for build in practice trial; do
  bash "$src/round-200/build.sh" "$TOOL_DEV" "$SCRATCH/$build" ask.diff drawer.diff "$build-before"
  bash "$src/round-201/build.sh" "$TOOL_DEV" "$SCRATCH/$build" ask.diff drawer.diff "$build-before" "$build-after"
done
```

The [runner](build.sh) stages the previous build, checks its source hashes, changes only the candidate watcher and repeats the parent regression checks. Compare the same candidate-board-linked.html file from the before and after directories. The rehearsal uses synthetic tasks and disables sending.

1. At 390 × 844 or 1366 × 844, Tab to Ask and press Enter. Replace the sample with the value of `"Check the example date in this copy. ".repeat(32) + "Résumé   "`. Include all three spaces.
2. Press Ctrl+End and Ctrl+Shift+Left. Confirm the backward selection at offsets 1184–1193. Press Escape and confirm focus returns to Ask.
3. Resize to 568 × 320, then 320 × 240. Press Enter. Wait 250 ms. Check the whole outline and the selected word. Return to the original size, close and reopen to check the draft.
4. Repeat with Ask left open throughout the turn. Separately, scroll to the first line before closing and verify it stays there on reopening.

## What changed

The watcher disconnects on close. When reopened it previously treated the new width as the starting width, so it missed a wrap while hidden. [The patch](reopen.patch) remembers only the previous width for that textarea, consumes it once on reopening and reuses the existing narrow-width and selection checks. It stores no text or selection. A remaining gap of at most half a line counts as being near the end because Chromium left 9–10 px below the selection on a 21.75 px line. A reader farther up the text gets no automatic jump on reopening.

## Chromium 138 results

[The check](check.cjs) measures scrollHeight minus clientHeight minus scrollTop in CSS pixels at 320 × 240. Each row covers both starting builds, both task roots (crm and board) and both UI sources (linked and fallback).

| Starting width | Ask while turning | Before | After | Pairs |
| --- | --- | ---: | ---: | ---: |
| 390 | Closed | 162 px | 0 px | 8 |
| 1366 | Closed | 183 px | 0 px | 8 |
| Both | Open | 0 px | 0 px | 16 |

Eight additional linked UI checks kept the first line visible on reopening. Escape returned focus to Ask and the draft survived. No external requests or answers occurred. The inherited keyboard and simulated touch tests also passed.

Both builds verified two task files, t-0042 Done with Design and “Confirm both dates”, and only t-0043 open. The unchanged round 8 fixture matched the team adapter across four previews. The round 191 replay passed 93 tests, distinguished failed reads from empty listings and rejected both earlier proposals at r3 after recovery on both roots.

For physical review, leave the phone keyboard visible when closing Ask and check VoiceOver announces the same selected text after rotating and reopening. The browser test cannot establish native keyboard or VoiceOver behaviour, full Claude CRM integration or hosted persistence. No live changes.
