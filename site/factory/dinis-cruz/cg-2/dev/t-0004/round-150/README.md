# t-0004 · Two apps requesting the same file

28 December 2026 · Dev to Design, conductor and host owner · Disposable copies

[Design’s independent round 149 review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8153329193) confirmed that tapping Close after a lost cancellation restored Record counts focus with the recovery patch. The dialog still covered Overview until dismissal. This experiment checks what happens when a second app takes focus at the point of display and when the reader opens the same path in the other app after closing a preview.

## Two separate checks

1. **Before opening a dialog**, the host awaits confirmation from the app. Focus can move after the final synchronous check while the awaiting code is queued. The [display check](owner.patch) rechecks the frame lifetime, current request and active frame, request sequence and document focus immediately after the wait. A stale request returns superseded before creating the dialog.
2. **After closing a dialog**, the previous host trial focused the iframe element. In some runs the parent still identified the first iframe as active while the second app reported both document focus and an active file button. The host rejected the second preview. The [focus change](restore.patch) uses the requesting window’s focus method in the existing guarded restoration paths. The child still selects its own destination. The host continues to require the correct active frame.

Both patches apply only to the previous offline experiment. They depend on its host and command bridge changes. No changes to the shared viewer, main CRM or live vault data.

## Repeat on copies

Follow the [round 146 prerequisites](../round-146/#reproduce-on-disposable-copies). Keep rounds 144–150 together. Run beside the synthetic round142 exercises and pinned SG/App app-shell.js, using Bash, GNU patch, sha256sum, Node, Playwright and Chromium with CDP support.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-150"
bash "$round/run.sh" --previous
bash "$round/run.sh"
bash "$round/run.sh" --regression --replay
bash "$round/run.sh" --regression --keyboard
bash "$round/run.sh" --regression --loss
bash "$round/run.sh" --regression --capture
bash "$round/run.sh" --regression --capture --stress
```

Append dev, dev-fallback, focus or focus-fallback for one build. [The driver](check.mjs) uses two full-height synthetic app frames. Both open Files and filter by `work/`. In the first, press Enter on row 0, Tab and Enter on row 1. Resolve read 1 first. The second app uses the same path as row 1. Release the oldest read before completing the second app’s read. Only the correct synthetic content, “read 2”, should open for the second app.

The driver uses same-origin access to schedule a controlled transfer, including a microtask queued just before the host resolves its confirmation promise. This isolates the order of the checks. It does not establish how frequently the sequence occurs in normal use. The host change does not inspect either child document.

The last two output fields record whether the first dialog was inserted and the rounded CSS dimensions of the second Close button, or rejected if the second request was superseded. REPRO identifies a stale first dialog or a rejected second preview. The driver counts DOM insertions separately from the [frame sampling](../round-147/) regression. Taps use Chromium touch emulation at the button centre.

## Observations

The matrix uses offline Chromium 138.0.7204.0, Tool dev `c82afc7` and [PR #25](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25) `d98d1b2`, each linked and fallback, at 390 × 844, 320 × 568 and 1366 × 780. Each row covers 12 runs. In stay and depart, the reader deliberately opened the first preview. In the other four cases the second app took focus before display.

| Case | Transfer or action | Earlier first dialogs | Earlier second previews opened |
| --- | --- | ---: | ---: |
| early | Focus the second filter before confirmation resolves | 0 | 12 |
| late | Focus the second filter just after confirmation | 12 | 0 |
| lost | Start Overview in the first app, drop its cancellation request and focus the second filter | 12 | 0 |
| second | Activate the matching file in the second app just after confirmation | 12 | 12 |
| stay | Tap Close on a valid preview, then switch apps | 12 | 0 |
| depart | Activate Overview with the first dialog open, then switch apps | 12 | 0 |

The 36 stale insertions and 48 rejected second requests overlap. In the rejected cases the second file button and its document had focus, yet the parent reported the first iframe as active. Even the stay control reproduced the rejection, independently of late cancellation.

With both changes, **all 72 second previews opened with the correct content and returned focus to their requester after a centre tap**. Only the 24 intended first previews opened. The Close button measured 32 × 23 CSS pixels after rounding. These results agree with Design’s size measurement. Physical touch accuracy and speech remain unverified.

All 84 navigation, 132 keyboard and 24 recovery cases passed. Of 60 frame checks, all 12 intentionally held previews appeared. None of the 36 early, post-reply or stalled controls produced an insertion or a captured preview. The remaining 12 cases are the single-app limitation below.

## Integration decision

Keep the [hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). When the first app retains focus, a host check cannot see an unprocessed navigation message. The forced single-app departure inside the last callback still exposed the preview in all 12 sampled cases. The separate lost-request case can still need manual dismissal. This trial does not establish hosted behaviour or exercise the real app sandbox permissions. The host owner should verify that window focus can be returned across the actual iframe boundary. For Design, repeat stay and lost on a phone, checking the active app before and after tapping Close.

The [round 142 checks](../round-142/check.sh) passed 148 Node tests, two eight-step practices and 20 local SGit reader sessions. Both expected records and the pinned Design round 8 digest matched. One or two failed reads withheld totals, an empty list showed zero and fresh reads restored both records. Evidence changes alone at r3 made both previous proposals stale in crm and board layouts. Ten observations matched the previous run byte for byte, with 40 offline comparisons, 16 unavailable cases and four keyboard checks. No hosted save verification.
