# t-0004 · Round 44 · Keep a task in its listed folder

**For Design, Claude and the conductor.** A one-level host can return a child as `{path:"t-0043.json"}` instead of `{name:"t-0043.json"}`. Both the [PR](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) and the compatibility build treated the first form as a file at the vault root. The viewer counted one or zero of two tasks and still offered draft text. It could also miss a newly occupied ID. This is a synthetic reproduction. The deployed host’s response format is unverified.

[children.patch](children.patch) resolves a bare filename against the directory being listed before deduplication. It preserves full paths and rejects an inconsistent parent in a one-level response. It leaves recursive root listings, the linked UI loader and the writer unchanged. Keep dev’s allocator and provider with Design’s revised progress controls.

## Reproduce a stale suggestion

1. Start with two open tasks, one in each folder. Use the legacy layout and ask for a draft. The suggested path is crm/tasks/org-task0001.json.
2. Before Show draft text, add a third task with that ID in board/tasks/. Return the new child as `{path:"org-task0001.json"}` when listing board/tasks/. Other records still use name.
3. The two baselines show the old copy. The study reports the ID in use, expires the draft and withholds the total. Refresh with all three records listed by name and ask again. All three builds now suggest org-task0002.json.

| Other synthetic input | PR and compatibility | Study |
| --- | --- | --- |
| Both task files use bare path | 0 rows, copy available | 2 rows |
| Only the board task uses bare path | 1 row, copy available | 2 rows |
| Both directories and files use bare path | Total unavailable on this fixture | 2 rows |
| Board folder incorrectly returns the CRM file | 1 row, copy available | Total unavailable, drafts paused |
| Name, full path or leading slash with full path | 2 rows | 2 rows |
| Unreadable task / genuine empty source | Paused / empty | Paused / empty |
| Only the field representing an existing filename changes after drafting | Copy withheld | Copy available |
| Same change plus an edit without a timestamp change | Copy withheld | Copy withheld |

[children.mjs](children.mjs) tests nine load and refresh cases and three changes after drafting on each UI path. All three cases of incomplete data that allowed a copy on the baselines cleared on the study. Both paths agreed in UTC, Los Angeles and Auckland. A failed listing can leave an earlier model in memory. The assertions check that the viewer withholds the total and draft actions until recovery. A host that silently omits a record cannot be detected by this patch.

## Design review and compatibility · 19 December 2026

Design confirmed [round 43](../round-43/) in Chromium with 300 checks including all 12 new keyboard cases. The new PR keeps Stop visible on resize and reports completed folders. Design reported 306 browser checks each on the PR and compatibility copy. Both hash pairs reproduced here. The PR still conflicts with dev and separately fails five extra Restore tests.

| Disposable build | Standalone HTML / linked JS SHA-256 prefixes | Targeted Node passes |
| --- | --- | ---: |
| Tool PR 14 at 9e393cc | 12144e5f14afb077 / 6ab6527f5591000c | 45 |
| Compatibility (revised) | dd9b92a430ce5c78 / 191fd560a07da9ba | 53 |
| Patched compatibility (study) | cb7f580e0eeb940b / 8204a2b84e09f069 | 53 |

The cancellation replay still issued zero obsolete listings after retry. All 11 stale or unverified inputs on the recursive fixture stayed blocked. The unchanged team viewer (109f32fc6d178a05) still allowed a proposal after one failed task read. Both study paths withheld proposals on one or two failures and recovered on retry.

## Replay from clean exports

Outside Git, export [Tool dev 51403b8](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) as dev and [PR 14 at 9e393cc](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/9e393cc86b3edd3be4e4a39d0f49dbd739a0f5d7) as branch. Keep exact file bytes. [assemble.py](assemble.py) verifies 27 inputs and creates a new revised directory with empty team keys.

Place the five code files in this round beside [routes.mjs](../round-30/routes.mjs) and the team fixture design/t-0005/round-8/data.json as data.json (bd38e6ffcf5357bf). Use Node 24.24 with linkedom/worker or set DOM_MODULE to a local worker module.

~~~bash
set -e
python assemble.py
cp -R revised study
(cd study && patch --fuzz=0 -p1 <../children.patch && patch --fuzz=0 -p1 <../keyboard.patch)
for d in revised study; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov && node --test crm/tests/*.test.mjs)
done
for zone in UTC America/Los_Angeles Pacific/Auckland; do
  TZ=$zone node children.mjs
done
~~~

A clean rebuild from only the pinned inputs reproduced both outputs. Outside Git the builder can print a metadata warning. With a matching synthetic PR build at branch/vov, use node children.mjs --compare to include that baseline.

## Independent checks

On an authorised synthetic two-folder copy, [shape.mjs](shape.mjs) can identify which case to test. Import listingShape into the test harness and run `await listingShape(sg.vfs.list.bind(sg.vfs))`. It lists the root and, where needed, the two known task folders. It returns aggregate counts and total listing time only. A positive leaf count means a bare path was seen. Nested paths at the root alone do not establish completeness. The diagnostic never reads file contents or enables a proposal. Its 11 local controls passed. Retry latency on a hosted viewer remains unmeasured.

[The keyboard patch](keyboard.patch) adds recheckLeaf and recheckLeafTaken. The browser fixture uses board/1 with a late collision in crm/tasks/, reversing the DOM replay. Run with Python Playwright and Chromium, setting CHROMIUM if needed.

~~~bash
set -e
for ui in crm-ui loader; do
  for suite in refresh reads; do
    python study/crm/tests/browser-vault-task-$suite.py study/vov/$ui/index.html
  done
done
~~~

The suite compiled and both new fixture variants ran separately in Node. All four browser launches stopped because Chromium was missing. Design can check the 12 additional native cases. No hosted writes, live data changes or integration.
