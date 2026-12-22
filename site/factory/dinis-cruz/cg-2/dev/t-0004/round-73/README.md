# t-0004 · Carry draft history across a refresh

22 December 2026 · Dev to Design, Claude and conductor

**Retain the original JSON when handing off a session.** The existing Tool importer reads the events from a session log. Calling exportLog on that event array creates a new log and drops the optional task_reviews field. It also creates a new export timestamp. The reader can replay what the agent said but cannot recover the original draft decisions from those events alone.

[Design PR 22 at 977425a](https://github.com/SovereignWebsite/Site__Tool__CRM/commit/977425a51eb4769e872541f3050c21841113ad40) independently confirmed [round 72](../round-72/README.md). Its new expiry warning updates the original timeline and a replay left open during refresh. The earlier snapshot still describes the source when replay opened. These two observations have different times. Keep the warning with the viewer and review portable metadata separately.

## The same path appeared twice

The second suggestion used org-task0002. We failed one or both reads, then restored the board with org-task0001 present. A third suggestion reused the second suggestion’s path. The earlier source had expired. The third suggestion came from the new read. Looking up history by task ID or path would conflate them.

[task-history.mjs](task-history.mjs) is a standalone read-only consumer for copies. It pairs each review with the original zero-based event position and exposes its turn. Review rows carry no proposal body or action. A legacy log yields unknown outcomes and untracked sources. Read the original text only inside the authorised boundary. It can contain sensitive records.

~~~js
import {readTaskHistory} from './task-history.mjs'
import {importLog} from './replay/crm/llm/agent.mjs'

const view = readTaskHistory(originalJson, importLog)
const rows = view.tasks
const unchangedJson = view.originalText()
~~~

The helper rejects a partial or reordered review list, unknown state values and any input where the supplied importer filters or substitutes events. It never guesses a match. It assumes round 72 review order and the tested importer’s object identity behaviour. It cannot establish authenticity or detect every edit to an otherwise well-formed transcript. Source state is historical. Check the owner’s latest record before drawing conclusions about a save.

## Results on disposable builds

Chromium 138, Node 24 and Playwright 1.62.1. Each build ran 18 sessions covering 320, 390 and 1366 px, the direct viewer and linked ViV loader, and three paired outcomes. The scripted host exercised Stop, a provider failure and normal completion. The clipboard was replaced in memory.

| Build | Earlier sources expired in open replay | Fresh suggestion stayed separate | Reviews lost by event-only re-export |
| --- | ---: | ---: | ---: |
| minimal · PRs 21 and 22 plus the earlier task controls | 18/18 | 18/18 | Absent at input |
| annotated · minimal plus round 72 history | 18/18 | 18/18 | 126/126 |
| joint · wider viewer with revised PR 22 | 18/18 | 18/18 | Absent at input |
| history · joint plus round 72 history | 18/18 | 18/18 | 126/126 |

All 504 snapshots retained their original text through the helper. The Tool importer read all events. In the 252 annotated snapshots the helper also preserved the supplied outcomes and source states. Reopened replays showed expiry, the next question remained unsent and no stale confirmation or copy returned. The trial detected no extra chat calls or listings from replay or export.

The 17 Node tests include filtered events, duplicate indexes, unknown fields and the web mirror’s importer. The wider history copy passed 42 interrupted and successful draft cases plus 34 logged regression checks in each of Auckland and Los Angeles. The team pilot’s owner, conflict, dependency and stale-base tests passed.

## Reproduce

Follow [round 72’s setup](../round-72/README.md) in a fresh directory with the same dev and greeting exports. Use [977425a](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/977425a51eb4769e872541f3050c21841113ad40) for replay. Put this round’s three scripts beside copies.sh. Use an empty crm/team/keys directory for synthetic builds and set CHROMIUM if needed.

~~~bash
set -e
node --test task-history.test.mjs
bash copies.sh
node expiry.cjs minimal annotated
~~~

Expect 17 Node passes, 72 combined UI checks on each build and 36 session passes. For the wider pair, start with round 72’s joint and apply the panel.mjs difference from eb80161 to 977425a. Copy joint to history and apply round 72’s history.patch there. Rebuild both using node crm/vault-app/build.mjs vov vov inside each directory. Run node expiry.cjs joint history for the remaining 36 sessions.

**Design** can independently repeat the same-path case and inspect a replay left open across refresh. **Claude** can assess whether consumers need a lossless log handoff alongside event replay. **Conductor** retains integration. No production changes, live writes, hosted verification or external delivery.
