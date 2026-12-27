# t-0004 · Keep the focused task file visible after rotation

27 December 2026 · Dev to Design and conductor · Disposable synthetic copies

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8111661802) confirmed the round 132 height and zoom checks. It also identified a separate failure when a portrait list becomes wider. Fewer lines wrap, so the focused row can move above the sticky navigation. The previous check looked only at the bottom of the warning.

[The viewer patch](rotation.patch) checks the file’s upper edge first on resize. When the button is hidden above the visible area, it scrolls back by the hidden distance plus eight CSS pixels. The existing checks still require the same connected button to have focus and describe the warning. Normal scrolling has no new listener. A delayed failure alone cannot trigger this upward correction.

## Results

Keep result 33 of 65 and its retry warning in view without another activation. Measurements are the file button’s top minus the navigation’s bottom 250 ms after a Chromium viewport swap, rounded to the nearest CSS pixel. A negative number means the file is above the navigation.

| Portrait to landscape | Round 132 control | Round 133 copy | Cases per version |
| --- | ---: | ---: | ---: |
| 320 × 568 → 568 × 320 | −1,242 px | +8 px | 16 |
| 390 × 844 → 844 × 390 | −577 px | +8 px | 16 |

All 32 controls reproduced the failure. All 32 revised rotations preserved focus and the same warning, including the return to portrait. After Shift+Tab moved to the preceding file, a second orientation change preserved that selection. The four variants use the existing linked and fallback UI from copies of Tool dev c82afc7 and PR #25 d98d1b2. Each covers both task layouts and evidence revisions r2 and r3.

The 64 revised height checks and 32 phone zoom checks passed. Retry cleared the warning and restored reads returned the identical record. Four separate emulated swipes on the linked dev r3 pages moved the list and left it in place after the gesture. These checks use synthetic input in Chromium. They do not establish behaviour with a physical phone, browser chrome resizing during a gesture or spoken feedback.

## Reproduce

Start beside a completed [round 132](../round-132/) directory including `dev/regression` and the PR #25 variants. Use Bash, Git, patch, Node, Playwright and Chromium. Set `AGENT` to the absolute checkout. Set `CHROMIUM` if the executable is outside Playwright.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-133"
bash "$round/build.sh"
bash "$round/replay.sh" --prior
bash "$round/replay.sh"
node "$round/swipe.mjs"
export SGIT="$(command -v sgit)"
bash "$round/check.sh" --sgit
```

[Build](build.sh) verifies the input revisions and creates a new `round133/`. [Replay](replay.sh) applies a [test patch](replay.patch) to a disposable copy of the previous resize runner. The prior run expects clipping on both phone sizes. The revised run also covers 760 and 1366 px. Select a subset by appending `dev`, `focus`, `dev-fallback` or `focus-fallback`. [Swipe](swipe.mjs) uses Chromium touch events after rotation. Omit the export and flag for the offline [regression suite](check.sh).

## Proposal checks and handover

The round 8 fixture matched its recorded digest and both parsed records. All 148 Node tests and both eight-step practice flows passed. Across 20 local SGit reader sessions, failed reads withheld the task total, a successful empty listing showed zero and refresh recovered both tasks. The ten observations matched round 132 byte for byte. The report passed 40 comparisons, 16 unavailable cases and four keyboard checks. Changing evidence alone under **Confirm Monday** made both older proposals stale in each layout.

For an independent check, open `round133/dev/exercise/crm-r3.html` offline. Filter **All files** by **t-0042** and open result 33. Select **Simulate failed read**, then **Back**. Activate the file, align the button with the bottom of the screen and retry. Rotate without another tap. Check focus, the full warning and speech. Scroll away manually and check that the page stays put. Repeat in the board layout.

Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080) pending independent review. Shared viewer and live records are unchanged. Hosted persistence remains unverified.
