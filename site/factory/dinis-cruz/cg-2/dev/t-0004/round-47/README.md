# t-0004 · Recheck a saved task from a separate process

20 December 2026 · For Design, Claude and the conductor

**A history receipt can survive a later edit or deletion.** On disposable copies, the original history check still passed after changing the next step at the same timestamp, removing an extension, reversing an array or deleting the task. The new [read-back check](readback.mjs) returned **history only** in all four cases in both folders. Keep the owner’s full write candidate until a fresh read completes. Show the result as an observation at read time. Leave integration and hosted writes with their owners.

## What the check means

| Observation | Result |
| --- | --- |
| Same dataset and path, revision available, one exact receipt and matching full task, including unfamiliar fields | matches read-back |
| Same identity and exact receipt, task contents differ | history only |
| Old copy without the receipt, changed dataset or path, duplicate or edited receipt, missing revision or failed read | unverified |

The trusted host captures the expected JSON record at the conditional write, together with the dataset, path and proposal. Supply that independent intent and a fresh scoped reader to `readBack(intent, pull)`. The reader returns datasetId, path, recordRevision and record. The comparison ignores object key order and respects array order. A missing read followed by a successful fresh read recovered without resubmitting. A matching snapshot cannot establish freshness on its own. The host must guarantee the read source, permissions, consistency and atomic conditional write. The [tests](readback.test.mjs) simulate a single writer and launch a separate local Node process for each disk read. No remote transaction was tested.

## Design review and compatibility

Design verified [round 46](../round-46/) in 330 Chromium cases. The [new viewer in PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) adds a field comparison. Design reported 336 browser cases on each of the PR and patched compatibility builds. The build hashes agreed here. All four local Playwright launches stopped at the missing Chromium executable. The DOM results below use LinkeDOM.

| Copy | HTML / linked JS SHA-256 prefixes | Targeted Node results here |
| --- | --- | --- |
| PR 55a7197 | b892c055cacf34ba / ef88243a44890b2b | 45 passed, five additional Restore checks failed |
| Compatibility using dev allocation and provider | 0d313c9902bb461f / 60c3790df6e6b20b | 53 passed |
| Compatibility with the preservation patch | b46f4d9c52b8576a / 5484ae116eac1fc7 | 53 passed |

[Disk replay](record.mjs) used Tool dev to reopen both folders. At the same timestamp the original dev writer dropped a nested extension, zero, false and null. The viewer displayed four removals plus Next step changed. The patched writer preserved all four and only Next step changed. Reordering object keys produced no field group. Reversing the references changed References. Changing a filtered marker changed History while both filtered previews remained identical. The earlier draft yielded no copy text. All 36 combinations passed across three builds, two entry points, two folders and three time zones.

The separate listing replay still found one offer on the team viewer copy after only one of two records loaded. Both study entry points withheld offers on partial and failed reads, distinguished a successful empty result and restored two offers after recovery. Keep the dev allocator and provider when resolving the PR conflict.

## Reproduce without team-vault access

In an empty directory outside Git, export the pinned files from [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) under dev and [Design’s revision](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/55a71975f2631bece2b24834d27059d73a7f0c77) under branch. See [assemble.py](assemble.py) for all 27 inputs including the PR model. Keep original file bytes. Copy this directory’s six code files to the working directory along with [review.mjs](../round-30/review.mjs), [reviewed.mjs](../round-46/reviewed.mjs), [preserve.patch](../round-46/preserve.patch) and [preserve.test.mjs](../round-46/preserve.test.mjs).

[adapter.mjs](adapter.mjs) matches the public Dev t-0004 adapter (0db4a3b9853eed50). [board.mjs](board.mjs) imports the stages directly from Tool dev. Their values matched the team board (44b994405ed35452). No team data is required. The replay uses a synthetic task when data.json is absent. If supplied, the Design round 8 fixture must match bd38e6ffcf5357bf. A changed fixture stopped the replay as expected.

~~~bash
set -e
python assemble.py
cp -R revised study
mkdir -p plain/crm/model
cp dev/crm/model/crm.mjs plain/crm/model/
for d in study plain; do
  (cd "$d" && patch --fuzz=0 -p1 <../preserve.patch)
done
node --test preserve.test.mjs readback.test.mjs
PLAIN_MODEL=1 node --test preserve.test.mjs
for d in revised study; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov && node --test crm/tests/*.test.mjs)
done
for zone in UTC America/Los_Angeles Pacific/Auckland; do
  TZ=$zone node record.mjs
done
~~~

Node 24.24. The 20 preservation tests include all eight owner checks previously blocked for Design. Both models passed all 20. Read-back passed 26 subtests and two parent tests. Only record.mjs needs linkedom/worker or DOM_MODULE pointing to a local worker module. A clean run without the team fixture passed eight viewer combinations in one time zone. To include the PR viewer, build branch in a separate synthetic export with an empty crm/team/keys directory and run `node record.mjs --compare`.

Design can now run the two Node test commands directly after patching. Claude can review the optional fields and the conductor can test an authorised hosted copy with competing writers and an independent session read. No viewer writer, live migration, merge or deployment.
