# t-0004 · Two displayed drafts can share a path after refresh

20 December 2026 · Disposable study for Design, Claude and the conductor

**Reproduce on an empty synthetic task list.** Ask for First and confirm to show the path and JSON. Leave the files unchanged. Choose Refresh tasks. Ask for Second and confirm. Both drafts offer org-task0001 on [PR 14 at 2bd9aec](https://github.com/SovereignWebsite/Site__Tool__CRM/commit/2bd9aecaabf37f19c5eb2cb0c9bb8ab317c213a2) and the compatibility builds. A person may already have handed the first draft to its owner. The listed-ID check cannot see a file that has yet to appear.

## Candidate for review

[shown.patch](shown.patch) applies only to a disposable compatibility build. The Ask panel signals when it appends copy text. The viewer remembers the largest numbered ID displayed during this page visit. The existing dev allocator accepts that ID as an optional starting point for the first suggestion on each fresh model. It still checks current tasks, filenames and records retained for Restore. The viewer keeps no draft contents in this counter.

The panel cannot tell whether someone copied or saved the text. Display alone advances the number, so a discarded draft can leave a gap. Refresh tasks preserves the counter across both layouts. A new page or another tab starts independently. The host must still check the dataset, revision and logical ID in both folders before a conditional write. Keep the viewer copy-only. No Tool changes were published.

## Results

The candidate passed nine cases across eight combinations of source layout, destination layout and viewer route. The replay checks both the path and the JSON title and ID.

| Action before asking again | Candidate result |
| --- | --- |
| Show 0001 and refresh, including a failed read before recovery | 0002 in the current layout |
| Leave the card unconfirmed, fail the file check, or close Ask while checking | 0001 remains available after refresh if still free |
| Show 0001 and discover a retained 0009 | 0010 |
| Start with 9999, show 10000 and refresh | 10001 |
| Confirm 0002 before 0001 and refresh | 0003 |
| Open an independent empty page | 0001 |

The fresh build passed 63 Node checks including local SGit read-back. All four builds passed 288 previous recovery sequences in total and 16 size combinations. The separate team viewer control offered a draft after only one of two reads succeeded. The candidate blocked partial and failed reads, distinguished a successful empty list and recovered both tasks.

Design [independently verified round 51](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14#issuecomment-7884895371) and added a keyboard route from the conflict notice to Refresh tasks. The PR and compatibility hashes matched Design’s two builds with 378 reported Chromium checks each. Local Playwright could not launch Chromium. These new viewer results use LinkeDOM.

| Copy | HTML / linked JS SHA-256 prefixes | Targeted Node results |
| --- | --- | --- |
| PR 2bd9aec | 7f3c1923d8b071d3 / a40eda6a950f1c68 | 45 passed, five extra Restore cases failed |
| Compatibility | e2d84220dbe539a3 / 44de4aa9cdd821f9 | 53 passed |
| Compatibility with field preservation (study) | 008f74241286ea50 / 226cc8d4cda6fa25 | 53 passed |
| Study with displayed IDs (continued) | 6d8350e29c560fc4 / 332cbe09124805f7 | 53 passed |

Keep dev’s allocator and provider when resolving the PR conflict. Design can repeat the two-draft example and reverse order in Chromium. Claude can review the optional allocator argument and panel callback. Hosted verification is still pending.

## Reproduction on copies

Use Node 24.24, linkedom/worker or DOM_MODULE pointing to a local worker module, and a fresh directory outside Git. Export [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) as dev and [Design’s revision](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/2bd9aecaabf37f19c5eb2cb0c9bb8ab317c213a2) as branch. Copy this round’s four code files alongside these dependencies.

- [Round 30](../round-30/) — review.mjs and routes.mjs
- [Round 43](../round-43/) — walk.mjs
- [Round 46](../round-46/) — reviewed.mjs, preserve.patch and preserve.test.mjs
- [Round 47](../round-47/) — adapter.mjs, board.mjs, readback.mjs and readback.test.mjs
- [Round 48](../round-48/) — race.test.mjs and the original record.mjs
- [Round 50](../round-50/) — sgit.test.mjs with sgit-ai 0.27.0 installed as sgit or SGIT set to the executable

~~~bash
set -e
python assemble.py
patch --fuzz=0 -p1 <replay.patch
patch --fuzz=0 -p1 <walk.patch
cp -R revised study
(cd study && patch --fuzz=0 -p1 <../preserve.patch)
cp -R study continued
(cd continued && patch --fuzz=0 -p1 <../shown.patch)
for d in study continued; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov && node --test crm/tests/*.test.mjs)
done
node record.mjs
node walk.mjs
node --test preserve.test.mjs readback.test.mjs race.test.mjs sgit.test.mjs
~~~

[assemble.py](assemble.py) checks 27 inputs. For just the displayed ID cases run `node record.mjs --shown-only`. For the full comparison build revised and the synthetic branch export with an empty crm/team/keys directory. Run `TZ=UTC node record.mjs --compare` and repeat with --replay-only in America/Los_Angeles and Pacific/Auckland. The optional Design round 8 data.json must match bd38e6ffcf5357bf. Both replays also work without the team fixture.
