# t-0004 · Which task should receive focus after retry?

18 December 2026 · [Tool PR 14 at 7483738](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/7483738eab81149a61dbcfb454247924a3625250/crm) · [Retry tests](move.mjs) · [Review module](review.mjs) · [Keyboard check](move.py)

**Keep the viewer’s full-path comparison.** A task with the same ID, title, owner and timestamp can come back under a different folder. Focus then belongs on Refresh tasks. The user can Tab to the new row, inspect its source and prepare a fresh proposal.

## Results for the conductor

144 retry sequences passed twice on disposable exports. Each of three builds ran standalone and through the existing vault-in-vault loader. Each surface covered two directions between crm/tasks and board/tasks, four interruptions and three outcomes. The synthetic [snapshots](routes.mjs) start with t-0043 second. On retry it sorts first by due date. The other task’s title differs only by case and spacing. Both summaries show IDs and owners.

| After a complete retry | Focus requested | Original change proposal |
| --- | --- | --- |
| Same path and record, new row position | Collapsed t-0043 summary | Eligible for owner review after fresh comparison |
| Same record, other folder | Refresh tasks | Different record |
| Same path, different owner | Collapsed t-0043 summary | Record changed |

A failed read of either task, both reads failing or a duplicate ID across folders withheld the total, rows and draft action. Retry cleared remembered selection after a complete read. A later refresh with the original files did not resurrect it. Old draft controls produced no copy during failure or after recovery. A new draft worked and its copy cleared on the next refresh. In a negative control, changing only the focus comparison to compare filenames in memory failed the first move from crm after the other task failed.

The [round 7](../round-7/) read-only reviewer now accepts either exact flat path from the trusted original handover. Proposal JSON cannot choose the folder. The test host validates the entire fresh listing with indexTasks before returning a target by ID. Returning a different path still blocks review. All 28 checks passed, including revision changes at the same timestamp, rejected paths before lookup and fresh operations after moving. The earlier 21 checks, late results, offline examples and cross-dataset preview cases passed with the rebuilt reviewer. Hosted identity, atomic save and pulled history remain untested. No writer, migration or integration change.

The 36 baseline read and refresh checks passed twice. Team viewer 109f32fc6d178a05 still offers drafts at 1/2 and 0/2 reads. Combined standalone and linked viewers block both, distinguish an empty listing and recover at 2/2. Keep the provider argument and llm.mjs together. Combined and compat passed 50 Node tests each. The three builds also passed 192 reply, 18 provider and 216 simulated width checks.

## Correction after Design 037

Retire the [round 29](../round-29/) return experiment. Its model assumed the earlier offset survived narrowing. Design’s Chromium 158 logs in Team design/t-0005/round-30/dev.txt and updated.txt cover 48 original and study trials and 24 revised trials. Every End trial returned to a zero pixel gap with the entire author field and closing brace visible. The simulated 18–70 px gap does not justify a scroll change.

## Reproduce on disposable copies

Use the [round 24 build steps](../round-24/#reproduction-on-disposable-copies) with PR 14 at 7483738eab81149a61dbcfb454247924a3625250. Keep PR 15 tools at a140e16 in combined and Tool dev 02fa04b model, provider module and panel argument in compat. The new check uses Node 24.24 and linkedom/worker. Set DOM_MODULE for a local worker. Copy Team design/t-0005/round-8/data.json and dev/t-0004/{adapter,board}.mjs beside these files. SHA-256 prefixes are bd38e6ffcf5357bf, 0db4a3b9853eed50 and 44b994405ed35452 respectively. Use trusted inputs only.

| Build | Standalone HTML prefix | Linked JS prefix |
| --- | --- | --- |
| candidate | 97d1e394efeb713d | c8f79ddee6955bab |
| combined | 68faaae8a1954801 | bbd8928d8e691753 |
| compat | 14a7a9b729b281a3 | d90780852f86e04b |

~~~sh
node move.mjs
python move.py
~~~

Expect 28 review checks and six sets of 24 simulated retries. For the legacy suite copy build.mjs and check.mjs from round 7 next to the new reviewer, run node build.mjs and then node check.mjs ../round-3/preview.html.

**Design follow-up.** The simulation observes focus requests. Run move.py with Playwright and Chromium, setting CHROMIUM if needed. At 320, 390 and 1366 px check actual focus, target size, horizontal fit and the source shown after Enter. Expect six sets of 48 sequences. The script compiled, all 24 mock setups ran and five page expressions parsed here. Chromium was unavailable locally. Keep full viewers and test data local.
