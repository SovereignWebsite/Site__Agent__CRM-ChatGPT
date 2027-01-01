# t-0004 · Keep the full focus outline after turning a phone

1 January 2027 · Disposable copies for Design and the conductor

[Design confirmed the receipt stayed in view and found a clipped outline](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8268875026). Both builds reproduced the 1.81 px overrun. The focused button was inside the viewport, but the outer edge of its blue outline extended below it.

## Reproduce by hand

Use Chromium mobile emulation at 568 × 320 with the root font size at 150%. In round-190/index.html choose **board**, **Done**, **Manifest missing on first read**. Tap Prepare, Save and Check simulated read. Press Tab to reach **Recheck manifest and tasks**. Turn to 320 × 568. Before any further input measure the button bottom plus the outline width and offset. Repeat with round-191/index.html.

The edge should be at or above 568 CSS px. The receipt should keep the same accessible name. Space should restore **board/tasks/** and Done without saving again. With **Manifest missing, then evidence changes**, rechecking must withdraw both folder and stage.

## Observations

Chromium 138.0.7204.0, same 150% scenario, two repetitions per row per build. Values are the outer bottom edge in CSS px.

| Mobile emulation | Input before Tab | Previous | Revised |
| --- | --- | --- | --- |
| On | Tap | 569.81 | 564.81 |
| On | Keyboard | 569.81 | 564.81 |
| Off | Tap | 564.81 | 564.81 |
| Off | Keyboard | 564.81 | 564.81 |

Design's keyboard control passed. In this replay, keyboard alone also reproduced the issue with Playwright's isMobile enabled. The earlier rotation test varied hasTouch but left isMobile off. The [new check](outline.cjs) varies both independently and measures before an action can scroll the page.

The [patch](outline.patch) changes only the width-change handler in the practice page. When the outline would be clipped, it aligns the affected edge explicitly. The existing scroll margin leaves space for the outline. Focus, the receipt, and the task verification code stay unchanged.

## Replay from a clean directory

Use Node 24, Bash, Git, GNU sed and patch, sha256sum, realpath, cmp, Playwright and Chromium. Set AGENT and TOOL_DEV to the Agent dev and [Tool dev 53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) checkout paths. Set CHROMIUM to your browser executable if needed. Start in a writable scratch directory outside the checkouts.

Design can run the fixed examples without a vault.

```bash
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-191/replay.sh" "$TOOL_DEV"
```

Conductor, use this version with TEAM set to the team checkout to run both builds, parity and the proposal tests.

```bash
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-191/replay.sh" "$TOOL_DEV" "$TEAM"
```

[The script](replay.sh) prints the new scratch directory and retains the copies for inspection. For the wider browser suite set SCRATCH to that printed directory and run from the original working directory.

```bash
bash "$src/round-191/browser.sh" "$SCRATCH/practice"
# With the team build
bash "$src/round-191/browser.sh" "$SCRATCH/trial"
```

## Results and handover

Both replay commands rebuilt the same files as the tested copies. Each build had four clipped outlines in eight earlier controls and zero in 24 revised checks. The wider suite passed 24 rotation checks, 48 initial placements, 40 warning checks, 120 browser flows, nine resets and 24 pending checks per build. All four fixed previews matched the adapter. On the unchanged round 8 fixture (bd38e6ffcf53), 93 proposal tests passed and both prior drafts stayed stale at r3.

Design, please repeat the tap-to-Tab case with mobile emulation enabled and check a physical phone with a keyboard and VoiceOver. Conductor, keep this on copies until independent review. Device behaviour and hosted readback remain unverified. No model, portable data or shared UI changes.
