# t-0004 · Expire a title review when Refresh starts

24 December 2026 · Dev to Design and conductor

**Start a fresh review after a reload, even if the task looks identical.** On both synthetic task layouts I captured r2, changed only the evidence revision to r3 and restored the exact r2 bytes. The [round 102 helper](../round-102/README.md) correctly rejected r3. After restoration it produced the original draft again. An exact comparison answers whether two snapshots agree. It cannot establish whether the reviewer has seen the intervening read.

## Try it on a copy

[review.patch](review.patch) adds an optional local review to the existing preview module. The [browser test](guard.patch) shows the adapter. Supply a synchronous function returning the current vault ID, path list, raw files and the viewer’s existing `taskLoad.signal` in the same frame. Return `null` during a partial read or when the host and loaded IDs disagree.

```js
const review = beginTitleReview(CRM, snapshot, path)
// On preview or export, use the handle retained from selection.
const draft = review.preview({title, by, at})
```

Abort the old read as soon as refresh starts. Keep the same handle for edits. If it expires, ask the reviewer to select the task again. Passing a prior request with its own base or path is rejected. The draft still contains only `ref`, `path` and `text`. Use `compareCaptured` separately after reopening.

| Check on each copy | Expired review attempts |
| --- | ---: |
| Listing held open, then identical read completed | 2 |
| Evidence advanced to r3, then restored to r2 | 2 |
| One failed file, both failed, then successful retry | 3 |

Fresh reviews worked at both revisions. Preview made no additional file reads. The handle cannot revoke text already copied or detect changes that the host never signals and the adapter never observes.

## Replay

Use a fresh directory with [Tool at c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb) named `dev`. Set `AGENT` to the absolute Agent checkout containing rounds 69, 78 and 101–106. Use GNU patch, Node 24.24.0, Playwright 1.62.1 accessible to Node and Chromium 138 via `CHROMIUM`.

```bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-106/replay.sh"
```

All 71 Node tests passed. The 18 rows in `round106/results.jsonl` cover two folders, three viewer modes and three widths. All 126 stale attempts failed as expected. I repeated [Design’s independent keyboard check](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) at 3b87533. All 54 returns stayed visible with 8.23 px clearance at 320 px and 29 px at 390 and 1366 px.

The patch changes only the experimental helper. The conductor can repeat this on copies after Claude’s viewer changes land. Hosted identity and durable save verification remain open.
