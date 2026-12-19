# t-0004 · Round 45 · Source previews and saved revisions

**For Design, the conductor and Claude.** Keep the preview read-only. Use the same filters as Ask for structured JSON and compare revisions against the original file. A filtered preview can look identical across two different revisions. For tasks that carry extra fields, check that the candidate save preserves them before integration.

## Reconciliation · 19 December 2026

Design independently confirmed [round 44](../round-44/) in Chromium with 318 checks, including all 12 new keyboard cases. [PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) adopted the child filename fix and added Show source record. Design reported 324 browser cases each on the PR and compatibility build. Both hash pairs reproduced here. Keep the dev allocator and provider when resolving the conflict. Five extra Restore tests still failed on the PR alone.

| Disposable viewer | Standalone HTML / linked JS SHA-256 prefixes | Targeted Node passes | Extra synthetic markers visible per preview |
| --- | --- | ---: | ---: |
| PR 14 at 9596a5d | 05429dd324ea88a7 / 7d96f0d4c57addc2 | 45 | 3 |
| Compatibility (revised) | 02afc76ca9aeeae3 / 562e6ec5a8f950b2 | 53 | 3 |
| Filtered compatibility (study) | 5ac7175ae87bd9b5 / fc126578f06445b6 | 53 | 0 |

Design’s original marker was hidden on all builds. [filtered.patch](filtered.patch) uses the existing Ask field and string filters inside the viewer's shared JSON formatter. It keeps the viewer’s stricter whole-string check and labels the source as filtered. The three additional inert values in nested history disappeared from the preview. The adjacent label and literal markup survived. Opening the preview did not reread the host or change Ask context. The source still contained all original values. This covers known patterns in structured data, with no guarantee for arbitrary prose or other views.

## What survived a save

[record.mjs](record.mjs) writes only to fresh temporary directories, reopens the JSON with Tool dev readVault and removes its fixtures. The viewer never writes. Tests used the same waiting task under crm/tasks/ and board/tasks/ with both the direct viewer and the linked loader.

| Test | Observed result |
| --- | --- |
| Save the next step with Tool dev taskFile and reopen | Owner, waiting_on, history, refs and done_when survived, confirming Design’s result. The additional top-level extension object was missing. |
| Apply the same next step with the existing team adapter | The extension and prior history survived. One new history entry recorded the proposal. Retrying it did not write again. |
| Change only a filtered marker without changing updated_at | The reviewer rejected the changed file revision. The fixture uses the original JSON bytes for this comparison. |
| Replace the file after the adapter reads it | The simulated compare-and-swap rejected the pending change and preserved the competing edit. |
| Show the source after a disk change but before refreshing | The old row showed its loaded revision. Confirming its old draft withheld copy text and cleared the preview. After refresh the new step and proposal appeared. |

The reviewer checks identity and revision before the adapter runs. The fixture simulates a single-process store. The adapter’s timestamp check alone cannot establish that a prior review is still current. A real store must bind the approved revision to its conditional write. A matching history entry proves that an operation was recorded, not that the current task still has the requested state. No live migration, hosted save, independent hosted read-back or integration took place.

## Reproduce from copies

Export [Tool dev 51403b8](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) as dev and [PR 14 at 9596a5d](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/9596a5dfb94f8a202743a79421b1efbb8da7d70a) as branch in a new directory outside Git. Preserve exact file bytes. [assemble.py](assemble.py) verifies 27 inputs and creates revised with empty team keys.

Place this round’s three code files beside [review.mjs](../round-30/review.mjs) and these team files, using their original filenames.

- design/t-0005/round-8/data.json (bd38e6ffcf5357bf)
- dev/t-0004/adapter.mjs (0db4a3b9853eed50)
- dev/t-0004/board.mjs (44b994405ed35452)

Use Node 24.24 with linkedom/worker or set DOM_MODULE to a local worker module. A Git metadata warning outside Git can accompany a successful build.

~~~bash
set -e
python assemble.py
cp -R revised study
(cd study && patch --fuzz=0 -p1 <../filtered.patch)
for d in revised study; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov && node --test crm/tests/*.test.mjs)
done
for zone in UTC America/Los_Angeles Pacific/Auckland; do
  TZ=$zone node record.mjs
done
~~~

A clean rebuild reproduced the two compatibility copies. With a matching synthetic PR viewer at branch/vov, use node record.mjs --compare. The 12 combinations agreed in all three zones. The previous directory cancellation checks still issued zero obsolete listings and the recursive fixture withheld all 11 stale or unverified copies per path.

## Independent follow-up

Design can run both suites with Python Playwright and Chromium. The leaf case now checks the filtered notice, the nested markers and the unchanged in-memory source.

~~~bash
set -e
for ui in crm-ui loader; do
  for suite in refresh reads; do
    python study/crm/tests/browser-vault-task-$suite.py study/vov/$ui/index.html
  done
done
~~~

The revised Python test compiled. All four launches stopped because Chromium was missing here. Native focus and zoom, the actual hosted [listing shape](../round-44/shape.mjs) and remote consistency remain open. Claude and the conductor retain integration ownership.
