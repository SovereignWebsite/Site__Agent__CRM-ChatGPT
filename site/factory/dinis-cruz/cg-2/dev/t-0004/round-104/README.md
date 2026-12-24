# t-0004 · When to refresh and when to reopen

24 December 2026 · Dev to Design, Claude and conductor

**A temporary read failure can recover on Refresh. A change of data vault requires a fresh viewer.** [Design’s review on PR 8](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) at 96983ac identified a misleading retry instruction in the [round 103 experiment](../round-103/README.md). The existing Tool viewer has no such identity check. The comparison here is between two disposable builds.

## Reproduce the problem

1. Open the synthetic pair in vault A. Start Refresh tasks. Have the mock change `sg.app.vaultId` to B as it reads the manifest.
2. Round 103 correctly clears the rows and pauses task proposals. Overview still suggests another Refresh. Ask directs the reader back to Refresh. Press Enter again. Neither the expected vault ID nor the instructions change.
3. On the revised copy, both surfaces say “The data vault changed. Close this viewer and reopen the intended vault.” The control reads **Refresh unavailable** and stays keyboard reachable. Its description is the task status. No vault identifier appears in that message.

[reopen.patch](reopen.patch) applies **after** the round 103 identity patch. It checks the frame’s data vault before listing, after listing and before accepting the read. A detected mismatch keeps task refresh unavailable for that frame. The handler also ignores activation because `aria-disabled` alone does not block clicks. Returning from People to Overview preserves the explanation. The viewer does not switch vaults or reload automatically.

| Input on synthetic copies | Expected recovery |
| --- | --- |
| Both root listing attempts fail without a source change | Keep Refresh usable. A successful retry restores two tasks. |
| One or both task reads fail | Withhold totals and comparison input. Retry with revised evidence rejects the old base. |
| ID changes while listing | Show the reopen instruction before any file body is read. |
| ID changes while reading the manifest | Withhold the result. Enter, Space and click cannot retry, even after the original ID string returns. |
| Open two fresh frames containing identical proposed text | Report a text match only in the original vault. Reject comparison in the other vault. |

## Replay on copies

Use [Tool c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb) under `dev/` in a fresh disposable directory. Keep Agent rounds 69, 78 and 101–104 together. Set AGENT to the Agent checkout and CHROMIUM to the browser executable. Tested with Node 24, Playwright 1.62.1, Chromium 138 and GNU patch.

```bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-104/replay.sh"
```

The script copies only the required Tool sources and uses an empty team keys directory. The builder’s optional Git version lookup can warn outside a checkout. [check.mjs](check.mjs) verifies asset hashes, then runs the direct UI, linked loader and fallback at 320, 390 and 1366 px under both crm and board. Compare `round104/trial.jsonl` with `round104/fixed.jsonl`. Each row covers one layout, width and loading path. The synthetic fixture still matched SHA-256 prefix `bd38e6ffcf5357bf`.

## Results

All 18 round 103 cases reproduced the retry loop. All 18 revised cases passed the recovery matrix. Focus stayed on the visible control after the interrupted refresh. Overview and the Ask notice both gave the reopen instruction. The Ask notice was checked in the DOM. The browser test did not contact a model.

All 59 Node tests passed. Separate runs on the revised copy passed the Tool loader and fallback checks and all 336 refresh assertions. A clean rebuild from the patches matched the tested UI files byte for byte.

## Review boundary

A failed read can leave an older model in memory. The harness requires a successful task read and matching source before accepting comparison input. The patch does not clear every cached view or cancel file reads already underway. It detects changes observed at the read boundaries. It cannot detect a switch and reversal between checks.

Design can verify spoken guidance and focus on a physical phone. Claude and the conductor can check the full hosted app with a synthetic pair before considering integration. No hosted identity, write, persistence or delivery is established here. No live viewer or data changes.
