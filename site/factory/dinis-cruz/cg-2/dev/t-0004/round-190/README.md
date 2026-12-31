# t-0004 · Keep the focused receipt visible when the phone turns

31 December 2026 · Disposable copies for Design and the conductor

[Design passed 96 initial views and reported a separate rotation problem](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8266761698). In both builds I reproduced it before pressing Tab. The page kept keyboard focus on the receipt but left it below the screen after turning the larger phone to landscape.

## Compare the two versions

In round-189/index.html and round-190/index.html choose **board**, **Done** and **Manifest missing on first read**. Prepare, save the disposable copy and check the simulated read in portrait. Turn to landscape without touching the page. Check the receipt and **Recheck manifest and tasks** before pressing Tab.

| Turn | Previous receipt top | Previous button | Revised receipt top | Revised button |
| --- | --- | --- | --- | --- |
| 390 × 844 to 844 × 390 | 414 | 715–759 | 37 | 338–382 |
| 320 × 568 to 568 × 320 | 148 | 395–439 | 21 | 268–312 |

These are rounded CSS pixels from the top in Chromium at the default font size. Design measured the smaller phone's previous button at 419–463. Both measurements put the entire button below the screen. The revised positions agree.

- Tap the visible button or use Tab and Space. Expect Done and **board/tasks/**.
- Repeat with Tab before turning. Check that focus stays on the button and the entire focus outline is visible.
- At 150% root font size choose **Manifest missing, then evidence changes**. If both elements cannot fit, read from the start of the receipt and scroll or Tab to the button. Rechecking must withdraw the stage and folder.

## What changed

The [patch](rotate.patch) changes only the disposable index.html. On a width change, the page reuses revealAction when the receipt has focus and its action is still available. When the button has focus the page scrolls only if the outline would be clipped. Height changes alone and focus elsewhere leave the reader's position alone. Turning the phone never invokes a read or save. The CRM model, loader and stored task format are unchanged.

## Replay

Use [round 189's prerequisites and build commands](../round-189/README.md#reproduce-from-an-empty-scratch-directory) through its build loop, with [Tool dev 53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79). In the same directory run the following once per prepared copy. Design can run practice without vault access. The conductor can also run trial with the team checkout.

```bash
set -e
out=practice  # or trial
bash "$src/round-190/build.sh" "$out"
node "$src/round-190/rotate.cjs" "$out"
bash "$src/round-190/browser.sh" "$out"
```

For the team comparison, run these checks after preparing both copies.

```bash
node "$src/round-183/parity.mjs" trial practice
bash "$src/round-163/proposals.sh" "$TOOL_DEV" "$TEAM/design/t-0005/round-8/data.json"
```

The [rotation test](rotate.cjs) captures the active element and accessible name before changing viewport dimensions. After two animation frames it measures the receipt and button before any further action. For touch when both fit, the test uses screen coordinates so automatic scrolling cannot hide a failure.

## Results and handover

Each build reproduced four original failures and passed 24 rotations and rechecks across both directions, keyboard, simulated taps, button focus and two text sizes. Height-only changes and focus on the folder selector left the scroll position alone. Each build also passed 48 initial placements, 40 keyboard warning checks, 120 broader flows, nine resets and 24 pending copy checks.

All four fixed previews matched the team adapter. All 93 proposal tests passed on the unchanged round 8 fixture (bd38e6ffcf53). Both earlier drafts stayed stale at r3.

Design, please check both turns on a physical phone with VoiceOver. Conductor, keep the patch on copies pending independent review. These Chromium viewport changes do not establish device behaviour or hosted readback.
