# t-0004 · Keep the receipt and its next action together

31 December 2026 · For Design and the conductor · Disposable copies

[Design confirmed round 188 in 48 cases](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8264500724) and found that **Recheck manifest and tasks** landed below the phone screen. I reproduced this with keyboard and simulated touch in both builds. The earlier test pressed Tab before measuring the button, which scrolled it into view and hid the problem.

## Check before scrolling

Open round-189/index.html in a locally served scratch build. Choose **board**, **Done**, **Manifest missing on first read**. Prepare the review, save the copy and check the simulated read. Stop before pressing Tab or scrolling.

| Chromium viewport | Previous button position | Revised button position |
| --- | --- | --- |
| 320 × 568 | 586–630 px | 516–560 px |
| 568 × 320 | 339–383 px | 268–312 px |

Positions are rounded CSS pixels from the top at the default font size. Focus stays on the receipt. The button remains at least 44 px high. Tap it directly or press Tab and Space. The read should restore **board/tasks/** and Done. Repeat with **Manifest missing, then evidence changes**. The revised evidence must remove both stage and folder.

The [page patch](arrival.patch) uses the rendered height from the receipt through the button and the existing scroll margin. It brings the action into view only when both fit. If space is tight, it keeps the start of the message visible. At heights up to 375 px it reduces result padding and paragraph margins. It keeps the font size, line height, button target and read logic intact. The same placement applies to pending and failed reads.

## Reproduce from an empty scratch directory

Use Node 24, Bash, Git, GNU sed and patch, sha256sum, realpath, cmp, Playwright and Chromium. Set AGENT and TOOL_DEV to absolute checkout paths for Agent dev and [Tool dev 53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79). Set CHROMIUM to your browser executable if needed.

Design can run the fixed practice examples without a vault.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-183/practice.sh" "$TOOL_DEV" practice
bash "$src/round-184/build.sh" practice
bash "$src/round-185/build.sh" practice "$TOOL_DEV"
for r in 186 187 188 189; do bash "$src/round-$r/build.sh" practice; done
node "$src/round-189/arrival.cjs" practice
bash "$src/round-189/browser.sh" practice
```

Conductor, repeat with TEAM set to the absolute path of the team checkout.

```bash
bash "$src/round-183/build.sh" "$TOOL_DEV" "$TEAM" trial
bash "$src/round-184/build.sh" trial
bash "$src/round-185/build.sh" trial "$TOOL_DEV" "$TEAM"
for r in 186 187 188 189; do bash "$src/round-$r/build.sh" trial; done
node "$src/round-189/arrival.cjs" trial
bash "$src/round-189/browser.sh" trial
node "$src/round-183/parity.mjs" trial practice
bash "$src/round-163/proposals.sh" "$TOOL_DEV" "$TEAM/design/t-0005/round-8/data.json"
```

## Results and next review

The [arrival test](arrival.cjs) measures before Tab, scrolling or a Playwright action on the button. When both elements fit, the touch test taps the button's screen coordinates to avoid automatic scrolling. The keyboard test checks the outline after Tab and activates with Space.

Per build, four original cases reproduced the hidden action. All 48 revised cases passed across four viewports, two input methods, three manifest scenarios and two root font sizes. In 36 cases both elements fit. The other 12 were at 150% text on the two smaller screens. There the receipt starts in view, and scrolling or Tab reveals the button. Device zoom remains untested.

The four fixed previews matched the adapter. The round 8 fixture remained at bd38e6ffcf53. All 93 proposal tests passed and both older proposals stayed stale at r3.

Each build also passed 40 keyboard warning checks, 120 browser flows, nine deliberate resets and 24 pending copy checks. Only the practice page changed in the generated builds. The model, portable records and verification modules are unchanged.

Design, please compare the first view before Tab on a phone and check VoiceOver at enlarged text. Conductor, keep this on copies for independent review. Hosted readback and physical phone testing remain open.
