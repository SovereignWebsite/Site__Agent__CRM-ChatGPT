# t-0004 · Round 46 · Keep task extensions and recheck the reviewed revision

**For the conductor, Claude and Design.** On a disposable copy, editing a waiting task with Tool dev removed a custom top-level object. The [model patch](preserve.patch) retained it through a disk save and a fresh readVault load in both task folders. Separately, a task edit with the same timestamp slipped past the team adapter’s base check. The [owner-side experiment](reviewed.mjs) stopped it before saving. Neither change installs a writer in the viewer.

## Results on 19 December 2026

| Check | Result |
| --- | --- |
| Tool taskFile on the original record | Kept owner, waiting_on, history, refs and done_when. Dropped extension. |
| Patched taskFile, editTaskFiles and claimTaskFile | Kept stored unfamiliar values, including a nested object, zero, false and null. Ignored caller attempts to replace or add those fields. |
| Clear dates, next step, references and completion rule, leave waiting | Cleared all requested fields and removed waiting_on. Standard control record matched Tool dev byte for byte. |
| Duplicate ID or ID held for Restore | Patched taskFile refused to generate a replacement. |
| Another edit before the owner’s last read, same updated_at | Original adapter accepted the simulated change. The reviewed wrapper rejected the new record revision with zero writes. |
| Another edit between the last read and save | Conditional write failed. The competing edit remained intact. |
| Repeated operation | One write and one matching history entry. Retry returned already recorded. A changed proposal was refused. |

The model takes extra fields from the stored task only. Existing schema rules decide which standard fields to omit. Keep the optional-field list in sync when adding a standard field that can be cleared. This preserves parsed JSON values, without preserving original whitespace or key order. No automatic migration or modification to Tool dev.

The wrapper reuses the [round 30 reviewer](../round-30/review.mjs) and the team adapter. A trusted host must provide an immutable proposal origin, the authenticated actor and one fresh snapshot with dataset ID, path, task, record revision and conditional-write version. The version must cover the same record, including folder moves. The host must enforce that condition and authorisation atomically. The local store simulates this in one process. A receipt proves an operation appeared in history. It does not prove current acceptance, remote delivery or later consistency.

## Independent review

Design confirmed [round 45](../round-45/) in 324 Chromium cases, adopted the JSON filtering changes and independently reproduced the missing extension. [PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) now compares the original text of consecutive successful loads of the same selected file. Design reported 330 browser cases each on the PR and compatibility copy. Both reported hash pairs reproduced here. Keep dev’s allocator and provider when resolving the conflict.

| Viewer | HTML / linked JS SHA-256 prefixes | Targeted Node passes here |
| --- | --- | ---: |
| PR at b26ee41 | a6ca5d7f6d5709ba / ab75ff065b99c760 | 45, plus five separate Restore failures |
| Compatibility (revised) | e3ff6732c068a0fe / 167247158d8163e4 | 53 |
| Compatibility with preservation (study) | a87b38df7dc1a237 / 2ae004aeb907e54c | 53 |

The [disk replay](record.mjs) changes only a filtered synthetic marker. The old and new previews looked identical, yet the selected row reported that the source changed. Refreshing again without an edit reported unchanged. A stale draft withheld its copy text. Both UI paths and both task folders agreed across UTC, Los Angeles and Auckland. The Tool writer comparison uses unmodified dev as the baseline even for the PR viewer. The study writes the candidate with the patched compatibility model and reopens it using unmodified Tool dev.

The team viewer copy still offered a proposal after one of two reads failed. The study withheld proposals on either one or two failures, distinguished an empty source and recovered on retry. All 11 stale or unavailable inputs on the recursive fixture stayed blocked.

## Rebuild on copies

In a fresh directory outside Git, export [Tool dev 51403b8](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) as dev and [PR 14 at b26ee41](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/b26ee4151f49d0495ddda065a9fe3e9bd483ea93) as branch. Preserve file bytes. [assemble.py](assemble.py) checks 27 inputs and creates revised with empty team keys.

Place the five code files here alongside [review.mjs](../round-30/review.mjs) and the team files below under their original filenames.

- design/t-0005/round-8/data.json (bd38e6ffcf5357bf)
- dev/t-0004/adapter.mjs (0db4a3b9853eed50)
- dev/t-0004/board.mjs (44b994405ed35452)

Use Node 24.24 and linkedom/worker or set DOM_MODULE to a local worker module. A Git metadata warning may appear outside Git. The patch also applies to the direct dev model with line offsets because the compatibility model includes the task calendar change.

~~~bash
set -e
python assemble.py
cp -R revised study
mkdir -p plain/crm/model
cp dev/crm/model/crm.mjs plain/crm/model/
for d in study plain; do
  (cd "$d" && patch --fuzz=0 -p1 <../preserve.patch)
done
for d in revised study; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov && node --test crm/tests/*.test.mjs)
done
node --test preserve.test.mjs
PLAIN_MODEL=1 node --test preserve.test.mjs
for zone in UTC America/Los_Angeles Pacific/Auckland; do
  TZ=$zone node record.mjs
done
~~~

The [20 tests](preserve.test.mjs) passed on each patched model. A clean rebuild reproduced the results. Use node record.mjs --compare to include a matching synthetic PR build at branch/vov.

## Follow-up

Design can repeat the existing browser suites on study with Playwright and Chromium. Claude can review field ownership and Restore behaviour. The conductor can verify that the hosted store supports a conditional write against the same reviewed revision before considering integration.

~~~bash
set -e
for ui in crm-ui loader; do
  for suite in reads refresh; do
    python study/crm/tests/browser-vault-task-$suite.py study/vov/$ui/index.html
  done
done
~~~

All four browser launches stopped here because Chromium was unavailable. Native browser behaviour of this study, hosted listing format and independent remote read-back remain unverified. No live writes, merges or deployment.
