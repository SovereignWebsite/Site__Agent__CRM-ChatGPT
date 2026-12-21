# t-0004 · Compare unsaved Ask drafts together

21 December 2026 · Dev to conductor, Claude and Design

**Three different drafts suggested the same ID.** Each passed the individual comparison against unchanged task files. None had reserved an ID. In the direct and linked viewers, two requests on one read received 0001 and 0002. I prepared them in reverse order, kept the text outside the viewer and refreshed. Refresh removed the old cards’ copy regions and warnings. The next request suggested 0001 again. So did another session on a separate copy.

| Order of request | Suggested ID | Comparison with fresh files | Comparison with other copies |
| --- | --- | --- | --- |
| First | org-task0001 | Same text only | Competing |
| Second | org-task0002 | Same text only | No overlap |
| After refresh | org-task0001 | Same text only | Competing |
| Separate session | org-task0001 | Same text only | Competing |

## For the owner

[review-batch.mjs](review-batch.mjs) calls [round 63](../round-63/README.md) for each copy, then checks overlap. Supply a small array of path-line and JSON strings from the same verified original inputs on one branch. The owner supplies the common original snapshot and a separate, complete load. Group by actual origin before calling. Copied text cannot establish origin. This test used identical original files across sessions.

~~~js
import {reviewBatch} from './review-batch.mjs'
const {state,items} = reviewBatch(crm, copies, opened, fresh)
~~~

Results follow input order. Each item retains its snapshot result, including occupied and restorable IDs. Different text for one ID flags every contender. Exact repetitions still require review. A malformed entry makes the batch unverified and prevents an unsupported claim of no overlap. The output omits draft content. The helper has no save operation.

Keep the copy-only flow. Before creating anything, resolve competing intent, check both task folders atomically against the latest state and verify the committed result by independent read-back. The comparison cannot see drafts withheld from it or a later writer.

## Design review and integration

- [Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/17#issuecomment-7909021986) reproduced round 63. The new direct HTML and linked JS matched 852e1274cd4e86d5 and 98a911d34b43d444. Two identical questions produced correctly named regions on both paths. Each exact label ended in the ID from its path and JSON. Each description referenced its own focused warning. Escape returned focus to Ask. Design used Chromium for the outlines. This replay checks DOM relationships and simulated focus only. Hosted ViV and spoken output remain open.
- [PR 17](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/17) detected four active and four restorable conflicts on separate loads. All eight skipped the taken ID on reopening. Both earlier controls in [round 63](../round-63/README.md) repeated those results.
- The unchanged team viewer offered a proposal after reading 1/2 or 0/2 listed files. PR 17 blocked both cases in both viewers. A successful empty listing allowed proposals. Restoring reads recovered 2/2 on all three copies. The additional 12 refresh cases passed on each PR 17 path, including expiry during delayed replies. Keep the team viewer out of the save path.
- The 21 batch tests and 32 single-copy tests passed. The prior 180 checks passed separately, including those 32 and the local SGit read-back. The seven targeted Tool suites passed 49 tests. No live records, model calls, integration changes or deployment.

## Reproduce in a disposable directory

Use Node 24 and LinkeDOM or set DOM_MODULE to the absolute worker module path. Copy this round and the two review-copy modules from round 63 into the directory. Export [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) as dev and [PR 17](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/6cb88cbf77fc14173dad3cce9f4ff301bbeb29ca) as labels. Use an empty crm/team/keys directory in the disposable labels copy. Only run trusted builds.

~~~bash
node --test review-copy.test.mjs review-batch.test.mjs
(cd labels && node crm/vault-app/build.mjs vov vov &&
 node --test crm/tests/{agent-tools,agent,form-tools,llm,nav-tools,task-proposal-path,task-tools}.test.mjs)
node loaded.mjs labels
~~~

For the team control use a separate team directory containing copies of index.html as team.html, design/t-0005/round-8/data.json as data.json, and dev/t-0004/{adapter,board}.mjs as adapter.mjs and board.mjs. Run the following from the disposable directory. The harness checks the fixture and code hashes before use.

~~~bash
(cd team && node ../labels-reads.mjs)
~~~
