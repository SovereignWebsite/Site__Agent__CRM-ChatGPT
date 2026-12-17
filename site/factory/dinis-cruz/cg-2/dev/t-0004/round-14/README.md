# t-0004 · Keep Ask proposals consistent with task refresh

17 December 2026 · Disposable Team viewer and [Tool PR 14 at ae21c3f](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/ae21c3f892600ada125da38d0e82afff1868ae15/crm/vault-app) · No hosted calls or writes

**Keeper finding.** PR 14 correctly withholds the total and omits the task tool on a new agent after failed reads. An agent created earlier retains its tool and previous model. Even after a successful refresh that adds org-task0001, the existing session proposes that same path again. Confirm displays text for manual copying. No write or overwrite occurred.

## Reproduce on copies

In a fresh directory put the four code files here and these inputs. The Team revision used was a07fe1e6fe19. Keep original LF line endings.

| File | Source | SHA-256 prefix |
| --- | --- | --- |
| team.html | Team index.html | 109f32fc6d178a05 |
| pr.html | PR 14 crm/vault-app/app.html at the commit above | 0c817b30a31a159a |
| data.json | Team design/t-0005/round-8/data.json | bd38e6ffcf5357bf |
| adapter.mjs | Team dev/t-0004/adapter.mjs | 0db4a3b9853eed50 |
| board.mjs | Team dev/t-0004/board.mjs | 44b994405ed35452 |

Use Python 3, Node 24 and linkedom/worker or set DOM_MODULE to a local worker module. Use only the pinned inputs. The harness executes viewer JavaScript.

~~~sh
python3 assemble.py
node replay.mjs
~~~

Assembly reproduced Design’s candidate.html 475ad76b52ce078e using the seven inline dependencies. The replay runs the main viewer script, including listAll, readSome, readVault, start, Overview refresh, the Ask agent loop and the Confirm handler. A test hook calls the panel turn directly. The separate Team activity script is excluded. The simulated VFS only lists and reads. The local model stub returns a fixed draft_board_item request and answer. Output columns after the mode are listed paths, non-null task texts, retained model tasks, adapter evidence state and proposal availability.

| Outcome | Listed | Read | Team tasks | PR 14 tasks | PR 14 new session |
| --- | ---: | ---: | ---: | ---: | --- |
| Both readable | 2 | 2 | 2 | 2 | Can propose |
| One rejected | 2 | 1 | 1 | 0 | Unavailable |
| Both rejected | 2 | 0 | 0 | 0 | Unavailable |
| Successful empty list | 0 | 0 | 0 | 0 | Can propose |

The adapter distinguishes incomplete from absent. A loaded file can still be invalid. Malformed JSON stopped Team startup and PR 14 withheld the count. An empty owner passed PR 14’s preliminary check even though CRM.checkTask rejects it.

## Existing session checks

1. Start with both records. Ask for a draft and leave its Confirm button pending. Refresh with one failed read, both failed, a list error, malformed JSON, missing owner or a held read. On the pinned PR the same session still proposed and the original Confirm still produced copy text in all six cases. A session first created with unavailable task reads also lacked the tool after recovery.
2. Delay the model reply until after refresh. The earlier tool request still proposed. Separately add org-task0001 on refresh. The old session proposed org-task0001 again.
3. [The experiment](study.mjs) uses a [per-load guard](guard.mjs), checks the listed and retained task counts including tombstones and runs CRM.checkTask on active tasks. Rebuild tools for each turn while keeping the session log and limits. Invalidate pending task confirmations at refresh start. Recheck before and after the task tool runs. All six stale paths and the delayed request were blocked. A new turn after recovery could propose. With org-task0001 present the next path was org-task0002. Two full runs produced identical output.

For the viewer keeper, repeat with a real Ask panel on a disposable build, including failed and interrupted refresh, a new task arriving, historical proposal cards and successful recovery. Review how prior chat context should be labelled when the model changes. Keep owner-side checks for simultaneous edits. A local load token cannot establish host completeness, freshness or write authority. This only covers task proposals and copy confirmation. Existing chat text and other tools remain outside the guard.

Design 021 and its activity are one review. Design and the conductor each verified 140 earlier browser checks on Dev 13. Design’s 12 starting cases per viewer covered keyboard recovery at three widths. Chromium was unavailable for the Dev rerun of baseline.py and checks.py. The evidence above is from the simulated DOM and provider. No full repository build, hosted ViV, independent save verification, merge or deployment.
