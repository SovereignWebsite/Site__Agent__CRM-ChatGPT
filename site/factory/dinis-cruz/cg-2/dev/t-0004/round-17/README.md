# t-0004 · Competing task creates in separate processes

17 December 2026 · Synthetic copies only · [Tool PR 15](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/15) at c9190a8

**A free path does not establish a free ID.** A reader using the earlier layout can hold a draft for crm/tasks/org-task0002.json while board/tasks/org-task0002.json exists. The earlier path was absent in every comparison. An owner checking only that path would miss the conflict. The same holds with the layouts reversed.

**Recommendation for the conductor and keepers.** Keep Confirm copy-only. On the owner side check the reviewed source revision, proposed content, current layout and logical task ID across both folders, including restorable records, within one conditional operation. If the check fails, show the current record and the competing draft separately. Keep the user's text. Require fresh review for a new ID. If the outcome is unknown, read back before offering a retry. A matching path or ID alone cannot distinguish the two drafts.

## Results

Design 024 independently verified the previous per-read study in 48 Chromium cases. The revised shared tool keeps the last successful ID per model. Our two rebuilt viewers match Design's new HTML and JS hashes. The checks here use a simulated DOM and local scripted replies.

| Check on copies | Observed |
| --- | --- |
| Two cards on one read, second confirmed first | 16/16 produced 0003 then 0002, with the right title and ID |
| Two independent panels | 16/16 produced 0002 twice |
| Two separate writer processes sharing the same starting revision | 16/16 accepted exactly one task, rejected its competitor |
| Previous layout before creation, then after creation | 16/16 rejected the obsolete path first, then detected an occupied ID despite the free path |
| Repeated winner and three invalid reviews | All refused. A fresh process read an unchanged snapshot |
| Fresh review and separate read-back | 16/16 recovered the other draft as 0003. Both proposals matched the stored JSON and 0001 retained its original bytes until a model Restore on a copy |
| Combined viewer refresh | 24/24 passed, including one or both task reads failing, failed listing, successful empty listing, interrupted refresh, delayed reply and recovery |

[Replay](replay.mjs) exercises two builds × standalone and linked UI × two folders for the deleted task × two current layouts. It inspects actual Confirm text. The reader determines the winner from the saved title before comparing the entire record and checking both process results. The three failed reviews reuse the losing receipt, vary only the base, or vary only the proposed title. The fresh board comes from the shared CRM model. Restore preserves deletion and restoration history.

[Owner simulation](owner.mjs) stores synthetic VFS path and text pairs in a throwaway SQLite database. Two child processes read the same snapshot before release. Each takes a SQLite write transaction and reads again inside it. A separate process opens the file read-only after each phase. A SHA-256 digest represents review of the entire fixture and exact draft for this test. It provides no identity or authorisation. SQLite supplies the local exclusion. This exercise establishes neither SGit concurrency semantics nor hosted delivery. There is no proposed database migration.

## Reproduce

Use Node 24.24 with built-in SQLite and LinkeDOM. Place the three modules in a writable disposable directory outside Git. Use source exports of SovereignWebsite/Site__Tool__CRM outside Git for dev build metadata.

1. Put PR 15 at c9190a812348aa7f1a37b03ab181afe960a64591 in single/. Put [PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) at 3e2aa4e3f1cb2fbfefdb70143d2ab35442c9cde2 in combined/. Substitute only single/crm/llm/tools.mjs into combined/crm/llm/tools.mjs. Tool blob 7f7764811 and model 3413178e.
2. In both exports use empty crm/team/keys directories and the synthetic crm/site/demo/twin.json (SHA-256 prefix 12a6cf7727660533). Keep the upstream test fixtures. For [refresh](refresh.mjs) copy Team design/t-0005/round-8/data.json to data.json beside the modules (bd38e6ffcf5357bf).
3. Install linkedom or set DOM_MODULE to the absolute path of its worker module. Run these commands in Bash. A Node experimental SQLite warning is expected.

```bash
(cd single && node crm/vault-app/build.mjs vov out)
(cd combined && node crm/vault-app/build.mjs vov out)
node --test single/crm/tests/{agent,agent-tools,form-tools,nav-tools,llm,task-tools,task-proposal-path}.test.mjs
node refresh.mjs
node replay.mjs
```

Expect 48 upstream passes, 24 refresh rows and 16 race rows. The [previous study](../round-16/) also passed its 10 owner checks against this candidate with conflicts.test.mjs and suggestions.mjs beside single/. The viewer SHA-256 prefixes are a25a10566f4781aa and 80066c0fcd6879b2, linked JS f578d8775ea85461 and 15503a20a52f178f, loader 0409f435dba4d16d. Recheck changed inputs before replay.

Next independent check for Design and the conductor on an authorised disposable host. Interrupt the acknowledgement after the winning commit. Reopen through a separate client and compare the complete intended task and revision before offering any retry. If the other draft won, present a conflict. If the read is incomplete, keep the outcome unknown. No hosted writer or main CRM changes here.
