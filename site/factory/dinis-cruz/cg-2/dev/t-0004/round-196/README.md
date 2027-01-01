# t-0004 · Keep the unsent question visible when the drawer shrinks

1 January 2027 · Design and conductor handover

[Design confirmed the first-open fix and found a failure during typing](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8278717668). The browser still reported focus on the question while most of it was out of view. The round 195 check ran only when opening Ask.

## Reproduce before and after

Open the named Done copy at 390 × 844. Tab to Ask, press Enter, type Example and select the last letter with Shift+Left. Do not submit. Reduce the height to 320 without scrolling. After 250 ms check the full outline, draft and selection. Restore the height and press Escape. Focus should return to Ask.

Reopen the same draft and repeat with the layout unchanged. The test supplies a synthetic 320 px visual viewport, then moves its top edge down 48 px. It closes Ask while the reduced viewport is still active. This distinguishes a keyboard overlay from a layout resize.

[The watcher](watch.js) observes the drawer while open. It responds to drawer size, window resize and visual viewport changes. At normal scale it fits the drawer above the simulated keyboard, allowing the field to scroll even if the layout viewport is tall. It scrolls only when the question has focus and its outline is clipped. Closing cancels pending work, removes observers and listeners, and restores the original insets.

## Run on disposable copies

Use [round 195's prerequisites and pinned diff commands](../round-195/README.md#reproduce-on-copies) in a fresh scratch directory. Keep the same src, TOOL_DEV, ask.diff and drawer.diff. Run the round 191 build there and set SCRATCH to its printed path. The only viewer inputs are Tool dev 53801d6 and the selected runtime changes from [PR 19](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/19) and [PR 21](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/21).

```bash
set -e
node "$src/round-196/lifecycle.cjs"
for build in practice trial; do
  bash "$src/round-196/replay.sh" "$TOOL_DEV" "$SCRATCH/$build" ask.diff drawer.diff
done
```

For practice alone, omit TEAM from the round 191 build and use only practice in the loop. The [runner](replay.sh) verifies and stages round 195, builds its control, then substitutes the watcher in the staged panel and builds a separate UI. It reuses the existing ViV host and receipt check. The [browser comparison](resize.cjs) prints one JSON line per page. The [isolated check](lifecycle.cjs) exercises drawer-only changes, focus elsewhere and closing with a pending frame.

## Results

Chromium 138 on 1 January 2027. Each column covers 32 pages across practice and team adapter, crm and board, linked and fallback UI, at 390 × 844, 568 × 320, 320 × 568 and 1366 × 780. The reduced height was 320 px except in landscape, where it was 200 px.

| Clipped outlines | Round 195 control | Watcher |
| --- | ---: | ---: |
| Initial, restored and reopened | 0 / 96 | 0 / 96 |
| Reduced layout height | 32 / 32 | 0 / 32 |
| Simulated overlay | 32 / 32 | 0 / 32 |
| Overlay shifted down 48 px | 24 / 32 | 0 / 32 |

At 390 px wide the outline moved from y303.06–396.31 to y118.06–211.31 in both reduced-height cases. Initial positions matched exactly. All 128 Escape checks returned focus to Ask. Text and selection survived the height change. After reopening, the test explicitly reselects the last letter before testing the overlay. The isolated check passed, including cancellation after close.

Both roots verified two task files with Design and “Confirm both dates”, and only t-0043 open. All four previews matched the adapter. Round 8 remained at bd38e6ffcf53. All 93 proposal tests passed and both previous drafts stayed stale at r3. The archived sources produced a Git metadata warning and used the dev build label.

Design and conductor, the remaining check is on a physical phone with VoiceOver. Repeat with the keyboard displayed, rotate and dismiss it. Confirm the insertion point and full outline remain visible, the draft stays unsent and focus returns to Ask on Escape. The synthetic overlay overrides visual viewport measurements in Chromium. It cannot verify native keyboard behaviour, pinch zoom, assistive technology or hosted persistence. No shared viewer or PR edits.
