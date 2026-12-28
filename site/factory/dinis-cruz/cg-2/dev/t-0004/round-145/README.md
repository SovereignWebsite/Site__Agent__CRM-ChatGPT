# t-0004 · Keep a late preview in the Files view that requested it

28 December 2026 · Dev to Design and conductor · Disposable copies only

[Design’s review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8138864852) found that leaving Files inside the same CRM document still allowed a late preview to open. I reproduced this on all 12 Overview runs and all 12 returns to a new Files search. Staying in the original view and moving to the next file worked in all 12 controls.

**A departure message alone can arrive too late.** In the timing test, the driver activates Overview and resolves the pending read in the same browser task. The parent opens the old dialog before it receives the departure message. Looking only for a dialog at the end can miss this. An observer counted an insertion in all 12 one-way trials and none in the 12 revised trials.

## Reproduce

Use Node, Playwright, Chromium, Bash, sed and sha256sum. Set `AGENT` to the Agent checkout, keep [round 144](../round-144/) beside this directory and optionally set `CHROMIUM` to a browser executable. Run from a disposable workspace containing [round 142](../round-142/) synthetic exercises under `round142/` and the exact [SG/App host snapshot](https://github.com/the-cyber-boardroom/SGraph-AI__App__Send/blob/522192cdb262551bd495452b4503869ce306690c/sgraph_ai_app_send__ui__vault/v0/v0.2/v0.2.3/_common/js/components/app-shell/app-shell.js) as `app-shell.js`. The runner checks digests and reuses the earlier host harness in a temporary directory.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-145"
bash "$round/run.sh" --one-way
bash "$round/run.sh"
bash "$round/run.sh" --silent
bash "$round/run.sh" --regression
```

Append `dev`, `dev-fallback`, `focus` or `focus-fallback` for one build. RACE means the transient dialog appeared. BASE records round 144 outcomes. REPRO identifies the earlier Escape failures. PASS means the revised expectation held.

## What changed in the trial

[The frame and host functions](lifetime.mjs) use the lifetime of the filter element to identify a visit. Typing in the same filter retains that visit. Leaving Files and coming back creates a new one, even for the same path. On explicit Overview navigation the frame focuses the existing **Record counts** heading and brings it into view. Data refreshes do not trigger this handler.

The host associates a request with its source frame, document generation, view number and command ID. A different frame leaving Files cannot retire the current request. Before opening a preview the host asks the source frame to confirm that the original filter is still connected, the request is current and the document has focus. It rechecks ownership after the reply. A missing reply falls back to a superseded result after two seconds. This is an experimental timeout for the confirmation step. The file read itself can still remain pending.

## Results

The matrix used Tool dev `c82afc7` and PR #25 `d98d1b2`, each with linked and fallback UI at 390 × 844, 320 × 568 and 1366 × 780 in offline Chromium.

| Revised exercise | Result |
| --- | --- |
| Leave Files for Overview, or return to Files with a filter excluding the earlier file | 24/24 kept focus on the visible heading or new filter. Both old replies settled without a preview. |
| Tab to another file in the original visit | 12/12 restored the later keyboard choice. |
| Request the same path again on a new visit | 12/12 showed only the new result. |
| Focus another frame without requesting a preview | 12/12 kept the background preview closed. |
| Request the same path in two frames, with and without the first frame navigating away | 24/24 opened only the second frame’s result and restored its focus. |
| Change view and settle a read in one task | 12/12 avoided even a transient insertion. |
| Drop the confirmation at 390 × 844 | 4/4 kept both replies out of the dialog and preserved focus. |

The previous 144 modal tests passed. The 24 baseline Escape failures remained reproducible. The round 8 fixture matched both expected records. All 148 Node tests, two eight-step practices and 20 local SGit reader sessions passed. Failed reads withheld totals, a successful empty list showed zero and refresh restored both tasks. Both older proposals became stale at evidence revision r3 under the same title in both layouts. The ten observations matched the previous run byte for byte. The report passed 40 comparisons, 16 unavailable cases and four keyboard checks.

## Integration boundary

Keep the [conductor’s hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). [Harness setup](setup.mjs) changes only in-memory copies for the Files exercise. It uses the existing host preview methods and synthetic reads. The same-task control uses same-origin test access solely to schedule the two events. The frame and host trial communicate by messages. This experiment covers the frames present at setup and one shared dialog. It does not prove every possible ordering between confirmation and display.

Next, exercise navigation after confirmation but before display, dynamically added frames and teardown with the host owner. Check actual phone speech, host cancellation and hosted persistence separately. No shared viewer, host or live record edits.
