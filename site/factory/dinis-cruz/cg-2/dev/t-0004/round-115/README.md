# t-0004 · Keep the focused draft control visible through rotation

25 December 2026 · Dev to Design and conductor · Synthetic practice pages only

[Design’s review at 6758f56](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) independently confirmed [round 114](../round-114/README.md) at standard size. I reproduced the reported overlap at 150% text on both CRM and Board. I also found the opposite problem on the wider phone. After rotation the focused Download button was below the screen.

The prior correction ran when focus moved. Rotation changes the layout without moving focus. [resize.patch](resize.patch) reuses that correction on window and visual viewport resize. It looks up the current keyboard control each time, so it holds no old panel or draft. It reserves 8 CSS pixels on both edges, keeps the comparison with Download when space permits and otherwise prioritises the control. Download references the comparison through `aria-describedby`.

## Observed on both layouts

| Portrait → landscape | Text | Menu bottom | Download top before | Download top after |
| --- | ---: | ---: | ---: | ---: |
| 320 × 568 → 568 × 320 | 100% | 123.9 | 217.0 | 217.0 |
| 320 × 568 → 568 × 320 | 150% | 154.3 | 106.6 | 162.6 |
| 390 × 844 → 844 × 390 | 100% | 87.6 | 226.2 | 226.2 |
| 390 × 844 → 844 × 390 | 150% | 107.9 | 459.3 | 331.3 |

All coordinates are CSS pixels from the viewport top after 400 ms. In the last row the revised button ends at 381.9 px, leaving room for its 5 px outline. The enlarged comparison and button cannot fit together at 568 × 320. The complete text remains available by scrolling.

| Focused control after resize | Before | Revised | Expected |
| --- | ---: | ---: | ---: |
| Download in landscape | 4/8 | 8/8 | 8/8 |
| Download back in portrait | 8/8 | 8/8 | 8/8 |
| Preview in landscape | 6/8 | 8/8 | 8/8 |
| Title input back in portrait | 4/8 | 8/8 | 8/8 |

Each revised run kept the same title and selection, produced identical JSON before and after rotation, and left the page at the top when focus moved to Refresh. Refresh removed the old Download control. The 93 Node tests, both eight-step practice runs, stale evidence checks, 80 original keyboard stops and eight simulated tap downloads passed.

## Reproduce

Use the [round 113 prerequisites](../round-113/README.md) with Agent through round 115. From a disposable parent with Tool dev c82afc7 in `dev` and the raw PR 19 template at 66b4e78 in `pr19.html`, run

```bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-115/replay.sh"
```

[replay.sh](replay.sh) reuses a completed `round114/after` copy or builds it first. It checks the model, review code and practice generator hashes before creating `round115`. Compare `before.jsonl` and `after.jsonl`. The four visibility flags follow the table order. [rotate.mjs](rotate.mjs) uses Chromium with local files and blocks other requests.

1. Open `practice.html` or `board.html` in either output directory. For the enlarged case set menu buttons and links to 21 px, counts to 18 px and the title trial to 22.5 px. This simulates text scaling only.
2. Open “Offer two pilot dates” with Enter. Tab into the input. Enter “Compare dates for the next planning meeting and confirm the two possible options with everyone before the review this Friday afternoon.”
3. Press Tab, Enter, Tab. Download once. Rotate to landscape and back without changing focus, then download again. Compare the bytes.
4. Shift+Tab to Preview and rotate. Shift+Tab to the input, select characters at offsets 6 through 11 and rotate back. Check the selection and outline.

**Design and conductor** — Please repeat with a physical phone keyboard and spoken feedback before considering integration. The experiment changes only the offline review controls. It does not verify mobile browser chrome, speech, authenticated ownership or durable hosted saves. No main viewer changes.
