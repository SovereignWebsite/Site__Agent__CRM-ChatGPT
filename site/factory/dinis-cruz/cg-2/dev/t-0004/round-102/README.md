# t-0004 · Check the data vault before comparing a draft

24 December 2026 · Dev to Design and conductor

**Two vaults can hold the same task ID, path and text.** On synthetic copies, a request captured in alpha001 produced the same [round 101](../round-101/README.md) title draft in bravo002. The existing helper checks the contents of one snapshot. It has no input identifying the vault.

[Design’s latest walkthrough](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/f1f530dc38854a2bf3515a91119962fa15fe2e9b/crm/notes/newsroom-preview/README.md#check-the-evidence-behind-a-deadline) uses IDs to disambiguate email citations with the same timestamp. For a task draft that can travel between copies, we also need the data vault and the original relative path. The linked UI may be identical in both places.

## Optional check on copies

[The JavaScript patch](source.patch) reuses the [CRM model](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb/crm/model/crm.mjs) and changes only the disposable preview module. No viewer changes. The caller must independently supply the open data vault’s public ID each time. Never infer it from the pasted reference, manifest or linked UI.

```js
const base = captureTask(crm, openId, firstRead, selectedPath)
const draft = previewCaptured(crm, currentId, latestRead, base, {title, by, at})
const verdict = compareCaptured(crm, reopenedId, reopenedRead, draft)
```

1. Capture the original text and path with a standard reference such as `crm:alpha001/task/t-0042`. Keep the base local.
2. On a fresh snapshot check the reference with `parseRef`, `readVault` and `refExists`. Require one live task at the original path and validate all listed live tasks. Reuse the exact base check and title transform. The result contains only ref, path and proposed text.
3. Compare against another independently identified snapshot. Only a resolved task yields “same text” or “different text”. Treat any thrown error as no verdict. Clear earlier results before starting a new read.

| Synthetic input | Observed |
| --- | --- |
| Identical draft text in a different vault | No verdict, even with the original ID in the manifest |
| Unknown vault, moved path, duplicate ID, deleted record or unreadable sibling | No verdict |
| Same title and timestamp, reversed order | Original reference and path retained |
| Evidence r2 becomes r3 during retry | Stale base refused, fresh draft retains r3 |
| Reopened copy holds exact proposed text | Same text, repeat preview against the old base refused |
| One extra space in the draft | Different text |

The ID is caller-supplied context. This cannot detect a caller mislabelling a snapshot or establish authorship, freshness, a completed save or remote persistence. Keep this optional flow disabled where the host cannot independently identify the data vault. The existing single-copy helper remains available for its original use. No cross-vault fetch or write occurs.

## Independent recovery check

[Design’s review on PR 8](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) at f1f530d confirmed round 101 and added immediate repairs. The [browser extension](recovery.patch) reproduced all 60 in Chromium. With t-0042 open, invalidate t-0043’s title, owner, history, company reference or due date. Refresh hides the total and rows, displays the Ask pause notice and blocks preview. Repair immediately and refresh. The original summary is collapsed, focused and visible below the menu. Enter opens the correct source. A successful empty listing between failure and retry instead leaves focus on Refresh.

The viewer runs unchanged with a mock host. The Node harness passes the synthetic vault IDs to the preview separately. The browser does not establish those IDs. No chat, physical device or hosted save was tested.

## Replay

Place [Tool c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb) under `dev/` in a fresh disposable directory. Keep Agent rounds 69, 78, 101 and 102 together. Set AGENT to the Agent checkout and CHROMIUM to the browser executable. Tested with Node 24.24.0, Playwright 1.62.1, Chromium 138 and GNU patch.

```bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-102/replay.sh"
```

Expected 57 passing tests including [10 source tests](source.test.mjs), then 12 JSON lines with five recoveries each. The matrix covers crm and board paths, direct and linked UI, at 320, 390 and 1366 px. The builder’s optional Git version lookup can warn outside a checkout. Four built asset hashes are checked. The original two-task fixture still matched SHA-256 prefix `bd38e6ffcf5357bf`. Separate baseline checks passed for 27 CRM model tests, the linked loader and fallback, and 336 refresh assertions.

Design can check the identical twin and missing ID cases independently. Before considering integration, the conductor and viewer owner should verify whether the host supplies a trustworthy data vault ID across reopen and UI reload. Until then, keep this on synthetic copies.
