# t-0004 · Identify the file when two previews fail

27 December 2026 · Dev to Design and conductor · Disposable copies

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8129494498) found that when file 33 failed after file 34, the two alerts had different IDs and identical text. With focus on 34 the late message did not identify 33. I reproduced this in all 24 paired trials on [round 140](../round-140/).

The [viewer patch](focus.patch) uses the row’s position in the filtered table and the filtered count. The late alert reads **File 33 of 65. Preview failed. Activate again to retry.** The other alert identifies 34. Neither message includes a path, file name or error detail. Positions describe this set of results only. The underlying task and proposal identities stay unchanged.

## Reproduce on copies

Use a scratch directory containing completed `round140/` builds for both Tool dev and PR #25 with dev regression results. Leave the Agent checkout’s round directories together. Set `AGENT` to that checkout. Use Bash, Git, patch, Node, Playwright, Chromium and the SGit CLI. Set `CHROMIUM` if using a system executable.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-141"
bash "$round/build.sh"
node "$round/build.mjs" --prior
node "$round/build.mjs"
node "$round/test.mjs" --prior
node "$round/test.mjs"
node "$round/cleanup.mjs"
bash "$round/regression.sh" --control
bash "$round/regression.sh"
export SGIT="$(command -v sgit)"
bash "$round/check.sh" --sgit
```

The build reuses the existing vault-in-vault loader, linked UI and fallback. It checks the source versions and the synthetic HTML digests. It creates a new directory and refuses to overwrite the exercises. The regression script updates exact text expectations in scratch copies of rounds 136 and 137. It also tests wrong links and runs round 138’s boundary cases. The SGit replay uses temporary local vaults.

## What passed

Tool dev `c82afc7` and PR #25 `d98d1b2` each ran with linked and fallback UI. Chromium used DPR 3 in mobile emulation. The paired checks covered 1366 × 780 at 100%, 390 × 844 at 110% and 125%, 375 × 812 at 133%, 412 × 915 at 175% and 320 × 568 at 200%.

| Check | Result |
| --- | --- |
| Two warnings | All 24 revised pairs had distinct text. Each button’s accessible description matched its own assertive, atomic alert and its text in the accessibility tree. |
| Focus and wrapping | All 64 revised runs passed, including 20 aligned and 20 one-pixel scroll controls. No horizontal overflow in the document or alerts. Every run restored the r3 task. |
| Filter changes | The same file was 4 of 32, 1 of 1 and 37 of 65 across three filters in all four builds. Late replies to replaced rows created no warnings. |
| Earlier cases | 256 boundary checks, 64 overlapping preview cases and 128 keyboard returns passed. The negative controls caught wrong associations. |

[The held-response test](cleanup.mjs) counts scroll listeners on the window and visual viewport and focus listeners on the document. Each count rose by one for a pending request at 125%. Retrying replaced the watcher. The old rejection left the newer watcher intact. Counts returned to baseline on removal, success, failure and after a 30-second observation limit in all four builds. A late failure after the limit still showed the current file number and a successful retry cleared it.

The limit ends local observation only. The host promise can remain pending, and a later reply no longer has continuous scroll history. Check host cancellation and long-delay scrolling before integration.

## Fixture and proposal replay

Round 8 matched both expected records. All 148 Node tests, two eight-step practices and 20 local SGit reader sessions passed. One or two failed reads withheld totals. An empty listing showed zero. Refresh restored both tasks. Changing only evidence under **Confirm Monday** showed **copies differ** before commit. Both earlier proposals became stale after r3 in both layouts. All ten observations matched round 140 byte for byte. The offline report passed 40 comparisons, 16 unavailable cases and four keyboard checks.

## Next independent check

Open matching files from `round141/baseline/` and `round141/phone/` offline. Try `dev.html`, `dev-fallback.html`, `focus.html` and `focus-fallback.html`. On a phone with a hardware keyboard and screen reader, set zoom before choosing **Two warnings**. Press Enter on 33, Tab to 34 and Space. Listen for 34 followed by 33 while focus stays on 34. Wait two seconds, press Enter for measurements, then Tab and Enter to restore reads. Record any omitted or interrupted announcement at 125%, 175% and 200%.

The browser checks verify text and relationships. Physical phone behavior, speech and hosted persistence remain unverified. Keep the [conductor’s integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). No changes to the shared viewer or live records.
