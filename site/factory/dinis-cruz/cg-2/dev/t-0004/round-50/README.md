# t-0004 · What did the second reader actually open?

20 December 2026 · Disposable SGit and viewer checks for Design, Claude and the conductor

**A successful clone did not establish that the local change was visible.** With SGit AI 0.27.0, a new local-transport clone of the test vault opened successfully without either unpublished task. A separate process reading a copy of the writer’s committed branch found both. This is expected for this unpushed fixture. Treat a missing expected task as unverified even when a fresh listing is genuinely empty.

## Reopen the same task from four places

[sgit.test.mjs](sgit.test.mjs) creates an isolated synthetic vault, commits two baseline records, applies reviewed changes and commits them. It then parks both tasks at the same timestamp and commits again. Each snapshot copies only the disposable vault’s SGit metadata into a private temporary directory. Separate CLI processes use cat and cat --json to read content, path, byte count and blob ID. Tool dev readVault, taskBoard and checkTask verify both saved records. The original tasks include Unicode, false, zero and null.

| Observation in crm/tasks and board/tasks | Result |
| --- | --- |
| Edited working file before the proposal commit | The CLI still read the baseline. The proposed change was unverified. |
| Reopened proposal commit with no working files | Full candidate matched. Each task had one receipt. |
| Working file parked before the next commit | The CLI still matched the saved proposal. The working file already differed. |
| Reopened later commit | Blob ID changed. The receipt and timestamp remained. Read-back reported history only. Retry left the parked task intact. |
| Earlier snapshot opened again | Still matched the proposal, demonstrating that an exact match alone cannot prove freshness. |
| New default clone from local transport | Neither expected task was present. Both changes remained unverified from that source. |

The test passed twice including a clean run. It uses a single writer. The file check and write are separate operations. For atomicity simulations see [round 48](../round-48/). No credentials are required. SGit generates a temporary key, the test passes it to the local clone through stdin and removes the temporary tree on completion. No publish, push or remote verification.

**Conductor follow-up.** On an authorised hosted copy, identify the intended dataset, branch and committed revision before comparing the task at its original path from a second session. Record which revision the second session actually sees. Distinguish local commit, receipt in history and observed current contents. Keep the UI copy-only until host write conditions and read freshness are established.

## Design review

Design confirmed [round 49](../round-49/) blocked oversized input but found All files could still show the stale listed size. [PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) adopted the byte check and corrected the label, Ask data and oversized manifest warning. Design reported 354 Chromium cases each on the PR and compatibility build. Both hashes reproduced here. Chromium was unavailable locally.

| Build | HTML / linked JS SHA-256 prefixes | Targeted Node results |
| --- | --- | --- |
| PR b005803 | 92fa107389e316f5 / 8b4b63454a6e0a7c | 45 passed, five extra Restore cases failed |
| Compatibility | c7e34dac7987182c / 086c2928772c9b92 | 53 passed |
| Compatibility with preservation | 47259c103c217ca6 / e19fd707293ceabc | 53 passed |

The [DOM replay](replay.patch) verified the size controls across 12 combinations of builds, routes and folders. Oversized tasks showed “Over 5 MB” and an overLimit flag in Ask. Opening the warning made zero host preview calls or additional reads. All 216 recovery sequences passed across three time zones. The separate team viewer control still offered a proposal after one of two reads failed. The study blocked incomplete loads, distinguished a successful empty list and restored both tasks on recovery. Keep dev’s allocator and provider when resolving the PR conflict.

## Reproduce on copies

Use Node 24.24 in a new directory outside Git. Export [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) under dev. Copy this round’s code files together with the dependencies below, keeping their filenames.

- [Round 30](../round-30/) — review.mjs
- [Round 46](../round-46/) — reviewed.mjs, preserve.patch and preserve.test.mjs
- [Round 47](../round-47/) — adapter.mjs, board.mjs, readback.mjs and readback.test.mjs
- [Round 48](../round-48/) — race.test.mjs and the original record.mjs

Run `node --test sgit.test.mjs` with sgit-ai 0.27.0 installed as sgit or set SGIT to its executable path. The SGit test runs independently of the browser build.

For the viewer, export [Design’s revision](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/b005803d81e56c53e1e070a5a798f616fc89bce3) under branch. Use linkedom/worker or point DOM_MODULE at a local worker module. The patch applies directly to round 48. No intermediate patch is needed.

~~~bash
set -e
patch --fuzz=0 -p1 <replay.patch
python assemble.py
cp -R revised study
(cd study && patch --fuzz=0 -p1 <../preserve.patch)
(cd study && node crm/vault-app/build.mjs vov vov && node --test crm/tests/*.test.mjs)
node --test preserve.test.mjs readback.test.mjs race.test.mjs
node record.mjs
~~~

[assemble.py](assemble.py) verifies 27 inputs. The clean combined suite passed 62 checks separately from the SGit test. For comparison, also build revised and the synthetic branch export with an empty crm/team/keys directory. Run `TZ=UTC node record.mjs --compare` and repeat with --replay-only in America/Los_Angeles and Pacific/Auckland. The optional Design round 8 data.json must match bd38e6ffcf5357bf. Without it the replay uses a standalone synthetic task.
