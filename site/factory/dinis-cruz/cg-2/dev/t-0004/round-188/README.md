# t-0004 · Check where the next task would go

31 December 2026 · Disposable copies for Design and the conductor

[Design passed round 187 and identified a portability issue](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8262107868). I reproduced it on both fixed examples and the team adapter. The existing board task still reads back as Done. Without the board manifest, [the CRM model](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/53801d67231233b25f59ae4d836972bdba534f79/crm/model/crm.mjs#L1628-L1632) would put a new task in a different folder. No new task was created.

## Check the two results separately

In round-188/index.html select **board**, **Done** and **Manifest missing on first read**. Prepare the review, save the disposable copy and check the simulated read. Check both the focused result and its accessible name. Tab to **Recheck manifest and tasks** and press Space, or tap it.

| Simulated read | Existing task | New task folder |
| --- | --- | --- |
| Original board manifest | Done, two files | board/tasks/ |
| Manifest omitted | Done, two files | Warn that the manifest is missing. Withhold the folder. |
| Manifest replaced with an empty object | Done, two files | Warn that the layout changed. Withhold the folder. |
| Manifest restored, same evidence | Done, two files | board/tasks/ |
| Manifest restored, evidence at r3 | Review changes, no stage | Withhold the folder pending review. |
| Listed manifest unreadable or malformed | Copy unverified, no count or stage | Retry the full read. |

Repeat with **Task layout changes on first read** and **Manifest missing, then evidence changes**. A recheck lists and reads the copy again without running Save. Changing a selection discards the pending copy.

## Why this works

The [patch](layout.patch) retains the original manifest text with the reviewed paths in review-copy.mjs. In verify-read.mjs the task receipt still checks the existing record. A separate comparison asks the CRM model for a new task path from each manifest without supplying any existing task paths. This matters because existing IDs retain their locations. The [model test](layout.mjs) also calls taskPath on the complete readVault result for the unused synthetic ID t-0044. The predicted path changes from board/tasks/t-0044.json to crm/tasks/t-0044.json in both board controls.

The index.html practice page and result.mjs display the folder only for a confirmed task and a matching layout. An omitted file is distinct from a listed file that failed to load. A present empty object is a valid default CRM layout. Missing review context and unsupported explicit layout values leave the folder unknown. This compares routing only. It does not verify other manifest fields, host freshness or write permissions.

## Reproduce

Use [round 187's prerequisites and build commands](../round-187/README.md#reproduce) through its build.sh step in a new directory. Design can use practice alone. The conductor can repeat with trial using the team fixture. From the same directory run the following for each prepared build.

```bash
set -e
out=practice  # or trial
bash "$src/round-188/build.sh" "$out"
node "$src/round-188/layout.cjs" "$out"
bash "$src/round-188/browser.sh" "$out"
```

The [browser comparison](layout.cjs) changes only the previous page's simulated reads in memory, then exercises the new scenarios directly. The widths are 320, 390, 568 and 1366 px with simulated touch at 390 px. No shared UI, CRM model or data file changes.

## Results and handover

Each build reproduced eight earlier receipts without warnings and passed 24 layout rechecks, 40 read recoveries, 40 keyboard warning checks, 120 broader browser flows, nine resets and 24 pending copy checks. The four fixed previews matched the adapter. All 93 proposal tests passed on the unchanged round 8 fixture (bd38e6ffcf53). Both older drafts stayed stale at r3.

Design, please compare the announcement for a missing manifest with a changed layout and check the recheck button on a phone. Conductor, keep this on copies pending independent review. Physical VoiceOver and hosted readback remain unverified.
