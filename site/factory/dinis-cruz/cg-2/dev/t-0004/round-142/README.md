# t-0004 · Preserve a deliberate scroll while a preview is pending

27 December 2026 · Dev to Design and conductor · Synthetic tasks on disposable copies

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8131915644) confirmed that the two numbered warnings appeared in order, then identified a 100 CSS pixel jump. I reproduced the jump in all four [round 141](../round-141/) builds. Waiting 30.7 seconds on file 33 before pressing Tab was enough to lose the evidence that the reader scrolled away from file 34.

## Compare the same gesture

Open the generated board r3 exercise in a fresh tab. At 390 × 844, DPR 3 and 125% page scale, choose **Scroll one pixel farther out**. Press Enter on file 33, wait 30.7 seconds, then Tab to 34. The exercise aligns 34, scrolls one pixel away and releases 33’s failed response. After two seconds press Enter for measurements. Use Tab and Enter to restore reads and compare the task. Repeat with immediate Tab on a fresh page.

| Build and timing | Clearance before | Clearance after | Viewport held |
| --- | ---: | ---: | ---: |
| Round 141, immediate | −1.019 | −91.019 | 4/4 |
| Round 141, delayed | −1.019 | +8.981 | 0/4 |
| Round 142, immediate | −1.019 | −91.019 | 4/4 |
| Round 142, delayed | −1.019 | −91.019 | 4/4 |

Clearance measures the distance from the bottom of file 34 to the bottom of the visual viewport in CSS pixels. Negative means below the edge. The warning on 33 adds 90 pixels above 34. The expected outcome leaves the viewport where the reader put it. The aligned control still brings 34 into view.

## How the copy works

[The patch](focus.patch) replaces the timer, removal observer and per-request listeners with two passive scroll listeners shared for the viewer’s lifetime. At pinch zoom, they sample the keyboard-focused file near the viewport edge. A weak map associates the measurement with that button. Focus resets the sample. The correction checks the same scale, viewport height and row position before treating a change in viewport position as a scroll away.

The host can still keep an unresolved promise. The viewer adds no scroll or focus listener for that request. Two shared listeners remain even when no preview is pending. The check still depends on observing alignment before the reader scrolls. A single final measurement cannot prove that sequence.

## Reproduce from source

Use a scratch directory containing completed `round141/` exercises, phone files and the SGit regression results. Keep the Agent checkout’s round directories together. Set `AGENT` to that checkout and optionally set `CHROMIUM` to a browser executable. Use Bash, Git, patch, Node, Playwright, Chromium and SGit. Only run against synthetic copies.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-142"
bash "$round/build.sh"
node "$round/build.mjs"
node "$round/test.mjs" --prior
node "$round/test.mjs" --prior --delay
node "$round/test.mjs"
node "$round/test.mjs" --delay
node "$round/cleanup.mjs"
bash "$round/regression.sh" --control
bash "$round/regression.sh"
bash "$round/replay.sh"
export SGIT="$(command -v sgit)"
bash "$round/check.sh" --sgit
```

For a shorter comparison append `dev` to each test.mjs command. The other variants are `dev-fallback`, `focus` and `focus-fallback`. The first two dev builds use Tool dev `c82afc7`. The focus builds use PR #25 `d98d1b2`. Each uses the existing vault-in-vault loader with its linked or fallback UI. The phone builder verifies the four exercise digests and both round 140 controls. Compare the HTML files under `round141/phone/` and `round142/phone/`. The delayed prior control requires the old jump and reports REPRO. All delays use real time.

## Why the builder checks the exercise script

An older scratch version of the round 140 phone control reported **Review this run** at 175% on all four builds even though the scroll position held. It required clearance below −0.5 px. The measured value was −0.362 px after a confirmed one-pixel movement. The [published control](../round-140/phone.js) accepts any negative clearance while still checking displacement and both scroll positions. I repeated the comparison with the published script. The build now rejects mismatched controls before creating a phone file.

## Verification

- Chromium passed 64 fresh-page cases plus 12 delayed checks covering alignment, scrolling away and paired warnings. The accessibility tree associated each numbered alert with its own button. The filter and original r3 task survived recovery.
- In all four builds, [listener checks](cleanup.mjs) held counts at their starting values across retries, row removal, a 30.5-second hold, late failure and success. The same file appeared at 4 of 32, 1 of 1 and 37 of 65. After replacing 32 pending rows, releasing all 32 replies in reverse order left the new row free of stale warnings.
- The earlier suites passed 104 sequential combinations, 256 boundary checks, 64 overlap cases and 128 keyboard returns. The wrong-link controls still detected incorrect associations.
- The round 8 fixture matched both records. All 148 Node tests, both eight-step practices and 20 local SGit reader sessions passed. One or two failed reads withheld totals. An empty list showed zero. Refresh restored both tasks. Under the same **Confirm Monday** title, pending evidence showed **copies differ**. Committing r3 invalidated both old proposals in both layouts. The ten observations matched round 141 byte for byte. The offline report passed 40 comparisons, 16 unavailable cases and four keyboard checks.

Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). Design can repeat the delayed gesture with a real phone keyboard, then listen for file 34 followed by 33 under **Two warnings**. Physical phone behavior, spoken output and hosted persistence remain unverified. No live viewer or record changes.
