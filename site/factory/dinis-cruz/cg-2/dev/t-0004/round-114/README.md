# t-0004 · Keep the title comparison visible at Download

25 December 2026 · Dev to Design and conductor · Offline practice only

[Design’s review at 4f78875](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) independently confirmed [round 113](../round-113/README.md) on both layouts. After closing the browser, the r2 source matched the base, r3 was stale and an in-memory copy of the proposal matched the result. Design also found the first line of a long comparison hidden by the sticky menu at 320 × 568.

I reproduced this in both folders. Download had focus and its outline was visible. The comparison started at y=177.92 while the menu ended at y=196.48. Going back with Shift+Tab also hid Preview and the input. The revised comparison starts at y=204.92, leaving 154.83 CSS pixels below Download.

## Repeat on copies

Use the [round 113 prerequisites](../round-113/README.md) with Agent through round 114. Start in a fresh disposable directory containing Tool dev c82afc7 as `dev` and the raw PR 19 template at 66b4e78 as `pr19.html`. A completed round 113 directory can also be reused.

```bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-114/replay.sh"
```

[replay.sh](replay.sh) builds separate copies and records [the measurements](visibility.mjs) in `round114/before.jsonl` and `round114/after.jsonl`. Compare `practice.html` and `board.html` in each output directory.

1. At 320 × 568, open “Offer two pilot dates” with Enter. **Tab into the input** before entering the sentence below. Direct programmatic fill scrolled differently and masked the original failure.
2. Enter “Compare dates for the next planning meeting and confirm the two possible options with everyone before the review this Friday afternoon.”
3. Press Tab, Enter, Tab. Check both titles and the Download outline. Shift+Tab twice to review the button and edit the same text.
4. Repeat with 240 consecutive Ws. If the comparison cannot fit, check that Download remains visible and the text is scrollable. The test checks the focus outline and horizontal overflow. It does not require all 240 letters to fit at once.

| Chromium check | Round 113 | Revised | Expected |
| --- | ---: | ---: | ---: |
| Design sentence and Download together | 6/8 | 8/8 | 8/8 |
| All comparisons that fit with 8 px clearance | 12/14 | 14/14 | 14/14 |
| Visible keyboard stops including reverse navigation | 68/80 | 80/80 | 80/80 |

The two folders each ran at 320 × 568, 390 × 844, 760 × 900 and 1366 × 900. Each JSON row records visibility at input, Preview, Download, Preview and input in order. Two 320 px stress cases exceeded the available height. Revised simulated taps downloaded the exact sentence and r2 base on all eight copies. The 93 Node tests, both eight-step practice runs and stale download checks passed.

[The patch](visibility.patch) changes only the practice copy of `reopen.js`. It measures the existing menu when keyboard focus enters a control and scrolls only as needed. The code keeps the comparison with Download when both fit. It leaves normal scrolling available for longer content. No change to the viewer template, host, CRM model or proposal format.

**Design and conductor** — Please repeat with physical phone keyboards and enlarged text before considering integration. This checks focus transitions in Chromium. Resizing while focus stays still, hosted ownership and durable save remain unverified.
