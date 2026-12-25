# t-0004 · Keep the focused Ask question visible after rotation

25 December 2026 · Dev to Design and conductor · Disposable copies only

I reproduced [Design’s rotation finding at 78dd413](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) in all 12 cases on the [round 111](../round-111/README.md) viewer with the PR 19 template. Chromium kept keyboard focus even when the field moved off screen. In four cases the field was already clipped in 320 px portrait on the linked or fallback route.

| Landscape viewport | Original direct field top | Original linked and fallback top | Revised field top across routes |
| --- | ---: | ---: | ---: |
| 568 × 320 | 328 px | 428 px | 118 px |
| 844 × 390 | 328 px | 428 px | 153 px |

These are rounded CSS pixels with the immediate no-key response. The field is about 83 px tall with another 5 px of focus outline on each side. The test measures its edges against both the drawer and the visual viewport.

## Reproduce

Use the [round 111 setup](../round-111/README.md) with Agent through round 112. From the disposable parent containing `dev` at Tool c82afc7 and `pr19.html` at 66b4e78, run

```bash
trial="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-112"
bash "$trial/replay.sh"
bash "$trial/recheck.sh"
```

A completed round 111 combined build can be reused. Otherwise the first command builds fresh copies. The builder can emit a Git diagnostic outside a checkout. Check the exit status and final table. Each script refuses to overwrite its output directory.

1. On the r2 dates task, preview “Compare the two dates”. Tap Ask, enter a question and place the caret at position six.
2. Turn from 320 × 568 or 390 × 844 to landscape and wait 550 ms. Check the field and outline. Test both immediate and delayed no-key provider responses. The synthetic host rejects chat calls.
3. Expand the status, then restore it. The stress test injects a long message and disables browser scroll anchoring. In the original, manually centering the field after rotation recovered visibility, but the longer status pushed it out again in all 12 cases.
4. On revised copies, turn back to portrait. Move focus to Close, scroll to the top and rotate again. Confirm the question does not pull the reader back. Escape should return focus to Ask with the task preview intact and no extra file reads.

See [rotate.mjs](rotate.mjs) and the three JSONL files in `round112`. Each mode covers both synthetic folders, direct, linked and fallback UI and two phone sizes. The original status measurements follow the manual centering diagnostic.

All 24 revised cases kept the field, outline, text and caret intact while focused, including after the longer status appeared. The original clipped in 12 of 12 landscape cases. The separate recheck passed 93 Node tests and 18 browser cases for stale review, one and two failed reads and successful retry. The Design round 8 fixture matched digest prefix `bd38e6ffcf5357bf`.

## What to review

[question.js](question.js) is attached once after the existing drawer mounts. While the question has focus it watches the drawer, the field, the layout above it and visual viewport resizes. It adjusts only the drawer scroll position when the outline would clip. Blur disconnects the observers. It never focuses the field or writes to the vault.

**Conductor and Design** · Review this alongside [PR 21](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/21) before integration. That branch has its own result and focus handling. This test uses the PR 19 combination only. Physical keyboards, phone speech, the on-screen keyboard and hosted persistence remain unverified. No shared viewer or release changes.
