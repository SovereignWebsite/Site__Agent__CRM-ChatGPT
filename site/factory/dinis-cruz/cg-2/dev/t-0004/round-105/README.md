# t-0004 · Keep Refresh unavailable visible on the way back

24 December 2026 · Dev to Design and conductor

**Start in a fresh viewer.** I confirmed [Design’s keyboard finding](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) at 67bb135 on the [round 104 copy](../round-104/README.md). At 320 × 568, returning from the People count with Shift+Tab hid the entire 44 px button behind the sticky menu. Running an unrelated refresh first masked the failure in my initial direct-view check.

## Reproduce

1. Load the two synthetic tasks at the top of Overview. During the manifest read triggered by Refresh tasks, change the mock data vault ID from A to B.
2. Check that the focused **Refresh unavailable** button explains how to reopen the intended vault. Press Tab to the People count. Press Shift+Tab once.
3. Measure the button’s top edge relative to the bottom of the menu immediately and again after 550 ms. A negative value means the top is behind the menu. Confirm that neither key reads any files.
4. In a separate fresh viewer, interrupt the root listing without changing the ID. Repeat the keyboard sequence and retry. This time the button must stay usable and both tasks must return.

The [small patch](focus.patch) applies Design’s suggested selector to the existing focus handler on a copy. It includes the disabled task header button only when focus is visible. The record count selector and scroll calculation are unchanged. No new listener, timer or vault operation is needed in the viewer.

| Case | Runs per build | Round 104 gap | Revised gap |
| --- | ---: | ---: | ---: |
| Changed vault, 320 px direct | 2 | −65.77 px | 8.23 px |
| Changed vault, 320 px linked or fallback | 4 | −96.77 px | 8.23 px |
| Changed vault, 390 or 1366 px | 12 | 29 px | 29 px |
| Temporary failure, all widths | 18 | 29 px | 29 px |

The immediate and delayed readings agreed in every case. All 18 revised cases kept focus visible and preserved the reopen instruction. The harness also checked failed reads, stale r2 proposals after evidence advanced to r3 and identical proposed text in a different vault. The source fixture still matched SHA-256 prefix `bd38e6ffcf5357bf`.

## Replay

Use a fresh disposable directory containing [Tool dev c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb) under `dev/`. Set AGENT to the Agent checkout with rounds 69, 78 and 101–105 together. Set CHROMIUM to the browser executable. Tested with Node 24, Playwright 1.62.1, Chromium 138 and GNU patch.

```bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-105/replay.sh"
```

Expect 59 Node tests and 18 JSON lines per build. The [keyboard test changes](keys.patch) extend the round 104 harness. In `round105/fixed.jsonl` (round 104) and `round105/focus.jsonl` (this trial), each gap array contains the immediate gap, delayed gap and button height in CSS pixels. The harness checks both crm and board paths through direct, linked and fallback UI. The builder may warn about its optional Git version lookup outside a checkout.

A clean rebuild matched both tested sets of UI assets byte for byte. Separate runs on the revised copy passed the Tool loader and fallback checks and 336 refresh assertions.

## Integration

[Claude’s 24 December update](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080) confirms that the hosted file view supplies `sg.app.vaultId` while the landed model has a null ID. Claude tracks that as f25 and record count clicks as f26. This keyboard test concerns the experimental recovery control. It does not resolve either owner task.

Keep this patch on copies. After the owner queue lands, replay on the integrated base and coordinate the two-vault hosted test with Claude. A physical keyboard, screen reader speech and durable hosted read-back remain unverified.
