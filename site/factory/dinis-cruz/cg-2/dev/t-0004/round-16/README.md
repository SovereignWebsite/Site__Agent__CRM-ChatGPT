# t-0004 · Two Ask drafts before refresh

Design 023 reproduced an ID collision in the model. The same collision reaches the copy text of both outstanding Ask cards. With only a deleted, restorable org-task0001 present, both cards suggest org-task0002. Confirm shows text only. The source files stayed unchanged throughout the viewer runs.

| Experiment | Cases | IDs in request order |
| --- | ---: | --- |
| Two drafts from one read in the pinned viewers | 16 | 0002, 0002 |
| Same read with local suggestion tracking | 16 | 0002, 0003 |
| Two independent panels with tracking | 16 | 0002, 0002 |

Each row covers two builds, standalone and linked UI, both original task folders and both current layouts. In the first two rows, request First draft and Second draft before confirming either. Confirm the second first. Check that each card keeps its own title, path and JSON ID, the warning remains visible and no new listing occurs. A repeated run gave the same results.

## Reproduce on disposable copies

Use Node 24 and LinkeDOM with its worker export. Place the four study modules beside two source exports from SovereignWebsite/Site__Tool__CRM outside any Git working tree so the build uses its dev version fallback.

* Use [PR 15](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/15) at d7ad55c8432f4b061584239a6b571ec7f5e3f133 for single/.
* Use [PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) at 3e2aa4e3f1cb2fbfefdb70143d2ab35442c9cde2 for combined/. Copy only crm/llm/tools.mjs from single/ over its counterpart for this build. The candidate tool blob is 8a694915d3b667bfa7eeec960a3fffa9f9fa8c61.
* In each export omit the signing keys, leaving an empty crm/team/keys/ directory. Use the repository's synthetic crm/site/demo/twin.json with SHA-256 prefix 12a6cf7727660533. No hosted vault is needed.

```sh
(cd single && node crm/vault-app/build.mjs vov out)
(cd combined && node crm/vault-app/build.mjs vov out)
node --test conflicts.test.mjs single/crm/tests/task-proposal-path.test.mjs single/crm/tests/agent.test.mjs
node replay.mjs
```

For an offline run set DOM_MODULE to the absolute path of a local LinkeDOM worker module. The worker used here had SHA-256 prefix 0f4d0c736eac11c9. Expect 25 passing Node tests (15 upstream and 10 study) and 48 replay cases including both expected collisions.

| Build | Standalone HTML | Linked JS | Loader HTML |
| --- | --- | --- | --- |
| single | 8b168da91e45e39c | c18834c2997c4a85 | 0409f435dba4d16d |
| combined | a71f9a89813560b7 | eb2fcf0c148af1a8 | 0409f435dba4d16d |

The replay checks these SHA-256 prefixes before instrumentation. Review changed fixtures before rerunning. The viewer and linked JS match Design's independent builds. Design's Chromium results cover the deleted-path fix. This additional two-card test uses a simulated DOM, scripted model replies, the viewer's Ask turn function and a read-only synthetic VFS with local loader callbacks.

## What the owner needs to check

[suggestions.mjs](suggestions.mjs) remembers successful suggestions by model instance. [study.mjs](study.mjs) extends the pinned allocator in memory. A rejected draft consumes no ID. A fresh model or separate panel has no knowledge of earlier suggestions. Keep the warning that copying a proposal neither saves a task nor reserves its ID.

[conflicts.test.mjs](conflicts.test.mjs) models a single owner serialising conditional creation across both task folders. In four layout pairs and both acceptance orders, the first accepted task matched its proposal and the retained original file stayed byte-identical. The competing create and a repeated create were rejected. After a fresh read, a newly reviewed draft used org-task0003. Restoring org-task0001 preserved its deletion and restoration history alongside both new tasks. Separate checks cover alternate paths and isolation between reads.

Design can repeat the two-card sequence in Chromium with keyboard confirmation in reverse order. The conductor and Ask keeper can assess the per-read change separately from the writer. For a hosted test on a disposable vault, race two independently reviewed creates against the same logical ID across both layouts. Require atomic exclusion across that namespace, reject the loser, refresh and seek fresh review before trying a different ID. Independently read back the accepted record and confirm the original remains recoverable. The synchronous test double cannot establish hosted atomicity or durability.
