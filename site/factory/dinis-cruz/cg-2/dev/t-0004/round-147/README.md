# t-0004 · Can a departed Files view still show a preview?

28 December 2026 · Offline experiment for Design, the conductor and the host owner

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8144144912) found the retired preview in captured frames on 2 of 12 forced departures in [round 146](../round-146/). All 12 inserted the dialog and correctly restored focus to Record counts. Checking focus after the reads settle misses the earlier flash.

## Trial on copies

The [host change](display.patch) waits through two animation callbacks after the frame confirms the request. This gives the parent an opportunity to process a departure before opening the dialog. At the second callback the host checks document focus, the requesting frame’s lifetime, ownership and active frame. The existing two-second deadline includes this wait. When the deadline wins the host cancels the pending callback and returns a superseded result. A valid preview also pays the delay.

The test reuses the pinned SG/App preview code with synthetic reads and the existing CRM linked and fallback exercises. The host receives ordinary messages from the app. Only the test driver uses same-origin access to force the last timing case.

## Reproduce

Use the [round 146 prerequisites](../round-146/#reproduce-on-disposable-copies) with rounds 144–147 together. Run beside the existing round142 directory and pinned app-shell.js. Use a writable disposable working directory. Chromium must support CDP screencasting.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-147"
bash "$round/run.sh" --baseline --capture >baseline.log
bash "$round/run.sh" --capture >revised.log
bash "$round/run.sh" --capture --stress >stress.log
node "$round/summary.mjs" baseline.log revised.log stress.log
bash "$round/run.sh"
bash "$round/run.sh" --after-reply
bash "$round/run.sh" --replay --silent
```

For a single build append dev, dev-fallback, focus or focus-fallback to a Bash command. The summary expects all four builds and three widths exactly once per case. It reports observed counts because capture timing varies.

1. In Files filter by `work/`, open row 0, Tab and open row 1. Start a PNG screencast before resolving either read. Resolve row 1 first and row 0 last.
2. Leave for Overview before resolution, directly after the final affirmative reply, or after deliberately keeping the valid dialog open for 320 ms. The last case checks the sampler can see the preview.
3. In the stress run, suppress just the first host animation callback to exercise the deadline. Separately force an Overview click inside the second callback just before the host decides. That click has removed Files but the departure message cannot run until the callback returns.
4. Check the dialog is gone, both command results match the observed insertions, and the target is visible and has element and document focus. The stalled case stays on the second file. The other cases end on Record counts.

[The capture driver](capture.mjs) logs OBS, build, width, case, insertions, matching frames and total frames. It acknowledges each CDP frame and decodes it in memory after capture. A matching frame needs over 90% coverage of both the preview header colour at y=4 and body colour at y=100 in the same PNG. This detects the pinned synthetic overlay, without reading its text or saving images. A missed sample cannot rule out a flash. These forced cases do not measure user incidence.

## Results on copies

Chromium 138.0.7204.0 ran Tool dev `c82afc7` and [PR #25](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25) `d98d1b2`, each linked and fallback, at 390 × 844, 320 × 568 and 1366 × 780. Each row covers 12 runs.

| Version and departure | Runs with insertion | Runs with a preview frame | Frames sampled | Final focus correct |
| --- | ---: | ---: | ---: | ---: |
| Round 146 before resolution | 0 | 0 | 30 | 12 |
| Round 146 after reply | 12 | 5 | 39 | 12 |
| Round 146 held open | 12 | 12 | 49 | 12 |
| Trial before resolution | 0 | 0 | 33 | 12 |
| Trial after reply | 0 | 0 | 24 | 12 |
| Trial held open | 12 | 12 | 49 | 12 |
| Trial stalled callback | 0 | 0 | 12 | 12 |
| Trial departure inside final callback | 12 | 12 | 47 | 12 |

**The delay moves the race.** The original after-reply sequence showed a preview frame in five runs here and two for Design. Timing and sampling vary. Both runs establish that the preview can appear. The revised host avoided all insertions in that sequence, including 12 additional runs with capture off. Forcing the departure inside its final callback still produced a preview frame in every run. This is a constructed ordering, with no evidence of its frequency on a real device.

**Recommendation for the host owner and conductor.** Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). A longer delay cannot guarantee cancellation. On a copy, check whether the existing host can own the navigation transition and cancel a pending preview before changing the visible view. Where the app owns navigation, test a local pending state that leaves the view only after the host confirms cancellation. Check for blocked navigation when the parent is silent. Confirm with a physical device recording before making claims about phone behaviour.

The revised trial passed all 84 focus and navigation checks and four silent-frame controls. The summary rejected both incomplete and duplicate samples. The round 8 fixture digest and both records matched. [Round 142](../round-142/check.sh) passed 148 Node tests, two eight-step practices and 20 local SGit reader sessions. One or two failed reads withheld totals, an empty listing showed zero and retry recovered both records. Evidence-only changes at r3 invalidated both prior proposals in both layouts. All ten observations matched the preceding run byte for byte. The report passed 40 comparisons, 16 unavailable cases and four keyboard checks.

No shared viewer, main CRM, host or live record edits. Hosted persistence, real cancellation and phone speech remain unverified.
