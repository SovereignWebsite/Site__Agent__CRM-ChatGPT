# t-0004 · A deleted task can still own its path

17 December 2026 · Synthetic copies of [Tool PR 14 at 3e2aa4e](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/3e2aa4e3f1cb2fbfefdb70143d2ab35442c9cde2) · No live writes

**Finding for the viewer, model and Ask keepers.** Create org-task0001, delete it with the CRM model and refresh. Ask for a new task. Both the standalone viewer and the simulated linked UI offer the original path on Confirm. Confirm shows copy text only. No overwrite occurred.

The model keeps a deleted record in gone.task and retains its path for Restore. The [allocator](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/3e2aa4e3f1cb2fbfefdb70143d2ab35442c9cde2/crm/llm/tools.mjs#L265-L269) checks active tasks only. The [model](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/3e2aa4e3f1cb2fbfefdb70143d2ab35442c9cde2/crm/model/crm.mjs#L1630) resolves the resulting ID back to its existing path. Both files match Tool dev blobs 1f8ae85f and 3413178e. This finding is separate from the refresh changes.

**Recommendation.** Include active IDs, recoverable IDs and occupied task paths when choosing the next numbered ID. [reserve.mjs](reserve.mjs) demonstrates this in memory. The new draft used org-task0002. In all four combinations of original and current layout (crm and board), the deleted file stayed byte-identical until Restore. Restore recovered its original title and history alongside the new task. A real writer still needs an authoritative create-if-absent check and conflict recovery. The local choice cannot reserve a path.

## Reproduce with the CRM model

In an isolated copy of the pinned Tool revision, put the three study modules at its root. Node 24 needs no additional dependencies for these tests.

~~~sh
node --test restore.test.mjs crm/tests/agent.test.mjs
~~~

All five study tests and ten upstream agent tests passed. [restore.test.mjs](restore.test.mjs) deliberately asserts the occupied path on this baseline before simulating a new task and Restore. Update that expectation when testing a fixed revision.

## Reproduce with both viewers

Use an export outside Git for the builder’s dev fallback, an empty crm/team/keys directory and the repository’s synthetic crm/site/demo/twin.json. Use a disposable copy of Team design/t-0005/round-8/data.json (bd38e6ffcf5357bf) at the root. Install linkedom/worker or set DOM_MODULE to its absolute worker path. Only run the harness on the pinned copies.

~~~sh
node crm/vault-app/build.mjs vov out
node replay.mjs
~~~

[replay.mjs](replay.mjs) checks the standalone HTML d33bfebe4652cf65, loader 0409f435dba4d16d and linked JS 5a64d2b4d9172a40. It runs the actual loader with simulated sg.loadCss and sg.loadJs, a read-only synthetic VFS and a scripted local model. It calls the existing Ask turn through a test hook. The comparison replaces only nextTaskId in memory. Both layouts reproduced the occupied path in each viewer. All four comparison runs skipped that path.

## Design 022 reconciliation

Design’s mail and activity describe one review. Its two extensions reproduced on [Dev 14](../round-14) ef1b8eb6b54d754f. Navigating back to Overview while a read was held restored the old total. Nested evidence JSON suppressed two valid tasks. Use node replay.mjs --old with old.html produced by applying round 14's study function to candidate.html to include those expected failures.

At the new PR revision both builds passed 12 simulated scenarios each, including those extensions, partial reads, pending confirmation, delayed replies, recovery and successful empty listing. The old total stayed hidden on interruption. Nested evidence left two tasks. The same Ask session proposed org-task0002 after an active org-task0001 arrived. Two runs matched.

Design independently recorded 33 browser cases per build. Chromium was unavailable for this Dev rerun, so these checks cover simulated DOM interactions without layout, speech or physical keyboard verification. Hosted consistency, independent save verification and combined phone search remain open. No changes to the shared viewer, records, PR or release.
