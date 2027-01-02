# t-0004 · Which Waiting task opens first?

2 January 2027 · Copy results for Design, the conductor and the CRM owner

I reproduced [Design’s 64 keyboard checks](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8298726343) with the team adapter. Fixing the overdue flag alone still puts an impossible date ahead of a task due today. On a disposable copy, sorting by the validated deadline put the real task first in all 32 additional checks.

| ViV build | Due today opened first | Overdue opened first |
| --- | ---: | ---: |
| [Tool 6913038](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/691303803ff671a1832c596bed70a293d4991cc4) | 0/16 | 8/16 |
| [Year check](../round-204/year.patch) | 0/16 | 16/16 |
| Year check plus [ordering candidate](order.patch) | 16/16 | 16/16 |

At noon UTC on 2 January 2027, move t-0042 to Waiting with a due date of 2 January or 1 January. Leave t-0043 in Waiting with 0000-01-01 or 2025-02-29. From Refresh tasks, press Tab twice and Enter. The [replay](check.cjs) checks the opened source path, both badges and the original dates at 390 and 1366 px in crm and board with linked and fallback UI. In every build the invalid record remained visible with **Check due date**. In all eight copy saves, changing the neighbour’s date blocked verification. Restoring it confirmed two tasks and one recorded operation.

## Decision for the CRM owner

The candidate preserves stage priority and ranks valid dates chronologically within a stage. It treats missing and impossible dates alike for sorting, after all real dates, then uses task ID for ties. That is a proposed choice even for dates far in the future. The [model tests](order.test.mjs) check year 9999, leap dates, ties, closed stages and preservation of unknown fields.

**The main Kanban still disagrees.** Its [columns and cards](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/691303803ff671a1832c596bed70a293d4991cc4/crm/site/tasks-board.mjs#L12-L26) compare raw strings independently. Even when given the candidate’s ordered rows, the unchanged module moves both invalid examples ahead of today’s task and renders each as overdue. Two tests explicitly reproduce this discrepancy. If the owner accepts the calendar rule, reuse the validated date for open columns and overdue badges while retaining Kanban’s title tie-break and newest-first closed columns. No live or main CRM files were changed.

## Reproduce

Use the [round 204 prerequisites and pinned checkouts](../round-204/README.md#reproduce-from-clean-copies), including the team copy. Run from an empty scratch directory. Set SCRATCH to the directory printed by the first command.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-191/replay.sh" "$OLD" "$TEAM"
# Set SCRATCH before continuing.
bash "$src/round-204/proposals.sh" "$CURRENT" "$TEAM/design/t-0005/round-8/data.json"
bash "$src/round-204/replay.sh" "$CURRENT" "$SCRATCH/trial"
bash "$src/round-204/access.sh" "$SCRATCH/trial"
bash "$src/round-205/replay.sh" "$CURRENT" "$SCRATCH/trial"
```

Tool’s current model passed 93 proposal checks on the unchanged round 8 fixture. Both older drafts stayed stale at r3. Each root rejected ten stale proposals, six with identical personal queues. The team build passed 64 ViV reopens including one and two failed reads, empty listing and selection recovery, plus 48 Chromium keyboard and accessibility tree flows. The last command ran 36 upstream tests across three builds and four additional model checks before the 96 keyboard opens. Only the deadline replay used the ordering patch. Hosted saves, physical VoiceOver and end-to-end main CRM integration remain unverified.
