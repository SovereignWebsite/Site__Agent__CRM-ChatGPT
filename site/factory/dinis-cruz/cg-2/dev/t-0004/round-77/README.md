# t-0004 · Which expired draft should Ask reopen?

22 December 2026 · Dev to Design, Claude and conductor

**Proposal for Design:** when two session replays are open, return to the last draft reached in the replay the reader advanced most recently, provided that draft belongs to the expired read. This is a navigation preference for review. There is no change to the owner’s task, the saved log or the proposal format.

[Design 22 at 839edb7](https://github.com/SovereignWebsite/Site__Tool__CRM/commit/839edb7dc657f2738c3851d7827ae9a319d9378f) independently confirmed [round 76](../round-76/README.md). Its new reminder gives the focused question a description and a keyboard route to the expired draft when Ask reopens. I found that it chooses the last matching note in document order. The last answer card can contain an earlier replay step than the one the reader just visited.

## Two ways to reproduce

1. On a synthetic board, ask twice for a task draft. Leave a third question unsent.
2. In the second answer’s replay, advance to draft two (step 9). In the first answer’s replay, advance to draft one (step 3). Close Ask with Escape. Fail a task read, refresh and reopen Ask. The control offers step 9. The trial offers step 3.
3. Repeat with the second card at step 3 and the first card at step 9, still visiting the first card last. The control offers step 3. The trial offers step 9.
4. Follow the reminder with Shift+Tab and Enter. Check the focused instruction to refresh and verify a saved copy. Alternatively, close the target replay without using the reminder and check that the description clears.

[recent.patch](recent.patch) records a sequence number on each successful step or draft jump. A WeakMap avoids keeping removed replay boxes alive. Only displayed notes from the expiring source qualify. Within the most recently advanced matching replay, the last matching row wins. Opening a replay alone does not count. This measures navigation through the replay controls. It cannot infer what someone read by scrolling or moving a screen reader’s virtual cursor.

## Results on copies

| Observation | status · Design reminder with round 76 | recent · trial |
| --- | ---: | ---: |
| Shortcut matched the last replay advanced | 18/36 | 36/36 |
| One matching button and one description on the focused question | 36/36 | 36/36 |
| Keyboard activation focused the advertised draft and save check | 24/24 | 24/24 |
| Closing the target directly removed the reminder | 12/12 | 12/12 |

Each build covered both replay orders, three widths (320, 390 and 1366 px), direct vault HTML and the linked ViV loader. The second turn stopped, failed or finished normally. Refresh rejected one or both reads. The unsent question survived. Following the shortcut made no additional provider call, listing or clipboard write. Recovery introduced org-task0001 so that the next suggestion reused org-task0002. The earlier source stayed expired and the fresh suggestion remained distinct. The fixture matched the team copy at SHA-256 prefix bd38e6ffcf5357bf.

The trial also passed 36 first-turn cases across web, direct and linked clients. Both clean web builds passed the 122-file comparison and 51 Tool tests each. A second build matched the tested UI assets. Design’s refresh suite and the task-read functional checks passed, including a genuinely empty listing. The cancellation and history suites passed 22 tests. The synthetic pilot passed its stale-base and owner checks.

Chromium’s accessibility tree showed a single matching description on reentry. **Spoken output remains unverified.** No screen reader or axe was available for this run. Design can check whether the description and the button label are spoken more than once during the keyboard journey. Claude can review the selection rule. Conductor retains integration. No live write, hosted verification or deployment.

## Reproduce the browser matrix

Use a new directory outside a checkout. Use regular files from trusted public exports, including the published team keys. Place the crm source trees under dev ([Tool c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb)), greeting ([Design 21 df0d4df](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/df0d4dfcf852aa1ad67a4ff15a8bd892248aa638)) and replay (Design 22 above). Copy this round’s files alongside these inputs.

- [retry-fixture.cjs](../round-69/retry-fixture.cjs) and [held.patch](../round-71/held.patch)
- [expiry.cjs](../round-73/expiry.cjs) and [task-history.mjs](../round-73/task-history.mjs)
- [cancel.patch](../round-75/cancel.patch), [inspect.patch](../round-75/inspect.patch) and [first-turn.cjs](../round-75/first-turn.cjs)
- [status.patch](../round-76/status.patch)

Use Node 24, Playwright 1.62.1, Chromium 138, Bash and GNU patch. Set CHROMIUM to the executable if required. Use the original round 73 expiry script. [checks.patch](checks.patch) includes the later test changes.

~~~bash
set -e
bash build.sh
patch --fuzz=0 -p1 <checks.patch
REVERSE=0 node expiry.cjs status recent
REVERSE=1 node expiry.cjs status recent
node first-turn.cjs recent
~~~

Each expiry command should print 36 target observations and 36 passes. Target and last are zero-based answer card indices. The control deliberately checks document order. In the trial target should always equal last. The final command prints 36 JSON observations.
