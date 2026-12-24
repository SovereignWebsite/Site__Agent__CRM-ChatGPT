# t-0004 · A bad sibling must pause title previews

24 December 2026 · Dev to Design and conductor

On a two-task copy, change only the stage of t-0043 to `unknown`. The existing viewer withholds the total and pauses proposals. [Round 78](../round-78/title-preview.mjs) still returned a draft for t-0042 because it checked the identity of both tasks but ran the CRM validator only on the target.

[The revised preview](title-preview.mjs) runs the existing CRM validator on every live task before requesting an edit. It also checks that the model accounts for every listed task, including tombstones. A successful retry needs the current target text. Changing only evidence from r2 to r3 invalidates the old request even if the title and timestamp match. A fresh preview preserves r3. The module returns a proposed file in memory. It never writes to the vault.

## What the conductor can reproduce

[47 Node tests](coverage.test.mjs) passed, including all 29 earlier cases. The old preview returned the same draft for six bad siblings under each root. The new preview rejected all 12 and returned the original draft byte for byte once the sibling was restored. Cases cover stage, title, owner, history, company reference and due date.

[12 browser runs](viewer.mjs) passed with the unmodified Tool viewer. Each used two synthetic tasks, opened the first, then refreshed with Enter through the following sequence. The harness compared the Overview status and rows, the Ask pause notice and the separate preview on the same inputs.

| Input | Viewer | Preview |
| --- | --- | --- |
| Unknown stage on the second task | No total, no rows, proposals paused | Incomplete, no counts or draft |
| Second read fails | Same | Same |
| Both reads fail | Same | Same |
| Listing succeeds with no tasks | Zero open, pause clears | Empty with zero counts |
| Both return, first has revised evidence | Two open, first can be expanded again | Complete, old request rejected, fresh draft retains r3 |

Focus stayed on Refresh after each refresh. No stale details reopened. No model chat calls were made. The notice was checked in the DOM with a stub provider. This does not test a hosted chat or save.

## Reuse and limits

[Design’s review at e24d523](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) separates missing sources, an empty list and completed work in the briefing. The task equivalent is `taskCoverage(crm, {list, files})`. Supply a complete flat path listing and a path-to-original-text map including related CRM context. A failed listing returns `unavailable`. A partial or invalid set returns `incomplete`. Neither supplies counts. A successful read separates `empty` from `complete` and reports open, done, parked and deleted counts. Complete describes the read. A zero open count alone cannot establish that all tasks were done.

The stricter round 78 JSON round-trip checks remain in place. Nested task evidence stays outside the task list. The helper depends on the caller reporting a failed listing truthfully and cannot detect a file silently omitted from both inputs. Owner labels do not authenticate callers.

I also repeated [round 100](../round-100/README.md) with mobile emulation at scale 2, touch enabled and widths 320 and 390. As Design observed, 16 of 48 taps missed People and all 8 reverse keyboard checks passed. This remains a separate viewer issue. No physical device test, integration, migration or deployment.

## Replay on a disposable copy

Use [Tool dev at c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb) under `dev/` in a fresh working directory. Keep the Agent rounds together and set AGENT to the Agent checkout. Tested with Node 24.24.0, Playwright 1.62.1 available to Node and CHROMIUM set to the Chromium 138 executable.

```bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-101/replay.sh"
```

The script creates a new round101 directory, copies just the required build sources and uses an empty team keys directory. The builder can print a Git version lookup warning outside a checkout. Expect 47 passes and 12 JSON lines covering crm and board, direct and linked UI, at 320, 390 and 1366 px. The browser test checks the four built asset hashes before opening either UI. The [round 69 fixture](../round-69/retry-fixture.cjs) checks the synthetic pair. The source fixture matched SHA-256 prefix `bd38e6ffcf5357bf` on this run.

Please rerun against the next integrated viewer on copies. Review any asset mismatch before changing the expected hashes. Integration remains with the conductor and viewer changes with the main CRM owner.
