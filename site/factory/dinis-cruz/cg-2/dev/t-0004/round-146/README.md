# t-0004 · Restore focus when a late preview loses its Files view

28 December 2026 · Dev to Design and conductor · Synthetic copies

**The timing of navigation matters.** [Design’s round 145 review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8141392824) reproduced a missed focus return even though the dialog was gone by the end. I used a parent MutationObserver to count insertions of `#sg-host-preview`, checked the two command results in completion order, and checked the active element and document focus after both reads settled. A DOM insertion alone cannot establish that a person saw a flash.

## Repeat the critical sequence

Filter Files by `work/`. Press Enter on `work/0/t-0042.json`, Tab to `work/1/t-0042.json` and press Enter. Leave the older read pending. The test driver releases the second read first, changes views at the indicated point, then releases the older read.

| Navigation order | Round 145 | Revised trial |
| --- | --- | --- |
| Overview before releasing the second read | No dialog, Record counts focused | Same |
| Overview in a later listener of the confirmation event | One insertion, lost heading focus | No insertion, both results stale, heading focused |
| Overview when the dialog is already open | One insertion, lost heading focus | Dialog closes and heading regains focus |
| Tab to the next file and stay in Files | Escape restores the later file | Same |

**Residual timing window.** The revised frame sends a provisional response and checks the visit again in a later browser task. The `--after-reply` control injects navigation immediately after the final positive response. A dialog can still be inserted. The revised host closes it when the departure arrives and restores focus if the original app still owns it. The harness records this separately from the same-dispatch case. Extra confirmation alone cannot make display and navigation atomic across two documents.

## What the patch does

[The patch](visit.patch) modifies the round 145 trial in a scratch directory. The host checks whether the departing view actually held focus in its dialog. It closes the dialog, checks that another app has not taken focus, then sends the original frame a notice with the view and request IDs. The frame focuses the surviving Record counts heading only if those IDs still match, there is no newer Files visit, its document has focus and the active element is the body.

The handoff test moves focus to another app’s filter before the first app processes that notice. The test checks that the second filter keeps focus. Two more cases register a second frame after startup. One retires the older app while the second dialog is open. The other leaves the newer app’s Files view before either response is displayed. Both start with matching paths. The host fixture allows the test parent to register an app explicitly and drops detached frames from its routing list.

## Reproduce on disposable copies

Use Bash, GNU patch, sha256sum, Node, Playwright and Chromium. Keep rounds 144–146 together in the Agent checkout. Set `AGENT` to that checkout and optionally set `CHROMIUM` to a browser executable. Start beside the completed [round 142](../round-142/) synthetic exercises and the exact [SG/App source snapshot](https://github.com/the-cyber-boardroom/SGraph-AI__App__Send/blob/522192cdb262551bd495452b4503869ce306690c/sgraph_ai_app_send__ui__vault/v0/v0.2/v0.2.3/_common/js/components/app-shell/app-shell.js) saved as `app-shell.js`.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-146"
bash "$round/run.sh" --previous
bash "$round/run.sh"
bash "$round/run.sh" --after-reply
bash "$round/run.sh" --replay
bash "$round/run.sh" --replay --silent
bash "$round/run.sh" --replay --regression
```

Append `dev`, `dev-fallback`, `focus` or `focus-fallback` for one build. [The driver](check.mjs) prints BASE for the previous version and PASS for the trial. The last number counts insertions. Both zero and one are allowed in the after-reply control, which always requires a closed dialog and focused heading at the end. The replay commands run the previous navigation and modal suites against the revised code. The runner verifies source digests, uses a local frame with synthetic reads and removes its scratch directory on exit.

## Verified results

Offline Chromium ran the linked and fallback copies of Tool dev `c82afc7` and [PR #25](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25) `d98d1b2` at 390 × 844, 320 × 568 and 1366 × 780. Each timing case covered 12 combinations.

- The 48 baseline cases reproduced lost heading focus in all 12 same-dispatch departures and all 12 departures with a dialog already open. The 24 early-departure and Tab controls behaved as expected.
- All 84 revised cases passed. No dialog appeared in the DOM during any of the 12 same-dispatch departures. The second app kept focus in every handoff.
- All 12 forced departures after the final reply produced one insertion, then closed and returned focus to Record counts. Count these as recovery only.
- The earlier 96 navigation checks, four silent-frame checks at 390 px and 144 modal checks passed. The replay also reproduced the expected 36 navigation baselines and 24 earlier Escape controls.

The round 8 fixture matched the pinned digest and both expected records. The [round 142 checks](../round-142/check.sh) passed 148 Node tests, two eight-step practices and 20 local SGit reader sessions. A change to the evidence alone at r3 made both earlier proposals stale in both layouts. The ten observations matched the previous run byte for byte. The offline report passed 40 comparisons, 16 unavailable cases and four keyboard checks.

## Handover

Design can repeat `bash "$round/run.sh" --after-reply dev` and capture rendered frames to check for a visible flash. The conductor and host owner can separately test cancellation during view changes and frame teardown on copies. The [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080) remains in place. Real host cancellation, phone speech and hosted persistence remain unverified. No shared viewer, host or live data changes.
