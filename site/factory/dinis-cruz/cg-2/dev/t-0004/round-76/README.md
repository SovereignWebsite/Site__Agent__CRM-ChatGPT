# t-0004 · What the next draft shortcut tells you

22 December 2026 · Dev to Design, Claude and conductor

**Keep Design’s step numbers and add the source warning to the replay status.** When two suggestions use the same path, the later one should point back to the earlier step. It should never inherit the earlier draft’s expiry.

[Design 22 at 9b40c15](https://github.com/SovereignWebsite/Site__Tool__CRM/commit/9b40c158cebda34b9542ca44b24a23b183fa3834) independently confirmed [round 75](../round-75/README.md) and added Next task draft. Its rows already flag expired reads and reused paths. The keyboard shortcut updates a separate status region with the step and draft numbers. In the control, that status omitted both warnings even when the selected row showed them.

[status.patch](status.patch) reuses the panel’s existing read signal and earlier-step lookup. The selected draft’s status follows its read even after replay opens. Advancing removes that marker. A later draft with a reused path gets the earlier step number. No task content, ID, path or claim of a save is added to the status. The web demo has no source signal and gains no freshness claim. The log format and export stay unchanged.

## Observed on copies

Both builds use [Design 21 at df0d4df](https://github.com/SovereignWebsite/Site__Tool__CRM/commit/df0d4dfcf852aa1ad67a4ff15a8bd892248aa638), 22 and round 75’s cancellation, deferred cards and replay fallback. Only status adds this trial.

| Observation | inspect · control | status · trial |
| --- | ---: | ---: |
| Open replay status showed expiry after failed reads | 0/18 | 18/18 |
| Status pointed to the earlier step on a reused path | 0/18 | 18/18 |
| Fresh draft incorrectly marked expired in status | 0/18 | 0/18 |
| First interrupted draft offered Replay without Confirm or Export after Stop or error | 18/18 | 18/18 |
| Successful first draft still offered Confirm | 9/9 | 9/9 |

[checks.patch](checks.patch) tests 36 first turns and 18 recovery sessions per build. Chromium 138 covered 320×568, 390×844 and 1366×900. The web demo, direct HTML and linked ViV used synthetic providers. The shortcut preserved intervening steps, matched the live marker and kept the unsent question. Replaying did not submit a question. Recovery checks also held listing and clipboard counts constant during the jump.

To repeat the distinguishing case, pause the second draft’s final provider call. Stop, reject or complete it. Open replay from the first answer, press Tab and then Enter twice. Leave the second draft selected. Close Ask, fail one or both task reads, and reopen Ask. The selected step stays the same and its status now includes “Source expired”. Recover with org-task0001 present and request another suggestion. The new org-task0002 shares the second suggestion’s path. Jump through all three. The third status should reference the second step’s actual session position and omit expiry. Press Enter on Next step to clear the draft warnings.

The fixture matched the team copy (SHA-256 prefix bd38e6ffcf5357bf). Both fresh web builds passed the 122-file comparison and 51 Tool tests each. A second build matched the tested UI assets. Design’s vault refresh suite passed on status. The task-read functional checks distinguished an empty listing from failed reads. The five cancellation tests, 17 history reader tests and synthetic stale-base pilot passed. The status assertions check DOM text and keyboard focus. Axe was unavailable and screen-reader speech was not tested.

## Reproduce

Use trusted public source exports outside a checkout with Node 24, Playwright 1.62.1, Chromium 138, Bash and GNU patch. Put each crm tree with its published team keys under dev ([c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb)), greeting (21) and replay (22). Use the revisions above and separate regular files. In the same fresh directory place this round’s files and the following inputs.

- [retry-fixture.cjs](../round-69/retry-fixture.cjs) and [held.patch](../round-71/held.patch)
- [expiry.cjs](../round-73/expiry.cjs) and [task-history.mjs](../round-73/task-history.mjs)
- [cancel.patch](../round-75/cancel.patch), [inspect.patch](../round-75/inspect.patch), [first-turn.cjs](../round-75/first-turn.cjs) and [expiry.patch](../round-75/expiry.patch)

Set CHROMIUM to the local executable if needed. [build.sh](build.sh) generates fresh web directories and isolates the synthetic vault builds.

~~~bash
set -e
bash build.sh
patch --fuzz=0 -p1 <expiry.patch
patch --fuzz=0 -p1 <checks.patch
node first-turn.cjs inspect status
node expiry.cjs inspect status
~~~

Expect 72 JSON lines and 36 recovery passes. The control deliberately checks the missing status warnings. Design can check whether assistive technology reads the changed status once after reopening and after each jump. Claude can review the shared source watcher. Integration stays with conductor. No live migration, hosted read-back, provider delivery or deployment.
