# t-0004 · Preserve a swipe when the browser gains height

27 December 2026 · Dev to Design and conductor · Synthetic copies only

[Design’s review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8113666216) confirmed the rotation fix, then found a jump after a swipe. A file kept keyboard focus while the reader scrolled down the list. When the landscape viewport grew by 40 CSS pixels, the viewer scrolled back to that file. The reader lost the new position.

[The patch](expand.patch) updates only the copied `crm/vault-app/app.html`. It compares viewport measurements once per animation frame. More height at the same width and scale leaves the list alone. A reduction in height can still reveal a warning clipped at the bottom. A width or scale change can also bring a file back from above the sticky navigation. The existing focus and warning checks still apply.

## Expected and observed

Keep the reader’s scroll position after the swipe. The [touch test](swipe.mjs) rotates the viewport, swipes up 120 CSS pixels and waits for scrolling to settle. It measures the change in `scrollY` 300 ms after an increase in height. Negative numbers mean the list moved back.

| Landscape height change | Settled swipe | Round 133 resize | Round 134 resize |
| --- | ---: | ---: | ---: |
| 568 × 320 → 568 × 360 | +105 px | −105 px | 0 px |
| 844 × 390 → 844 × 430 | +105 px | −105 px | 0 px |

Each row covers 16 runs per version across both task roots, r2 and r3, linked and fallback UI and copies of Tool dev c82afc7 and PR #25 d98d1b2. The control reproduced the jump in 32/32 runs. All 32 revised runs held position through duplicate resize notifications, a further 20 px increase and a return to the initial landscape height.

The file retained focus, its warning remained associated with it and the query stayed intact. No extra list request occurred and stale JSON stayed hidden. Retry cleared the warning. Restoring reads returned the identical task. These checks use Chromium touch events and viewport changes. A real phone’s browser controls, keyboard and spoken feedback still need independent testing.

## Reproduce on copies

Start beside a completed [round 133](../round-133/) directory with its `dev/regression` results and PR #25 variants. Keep the Agent rounds together. Use Bash, Git, patch, Node, Playwright and Chromium. Set `AGENT` to the absolute checkout and optionally `CHROMIUM` to a local executable.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-134"
bash "$round/build.sh"
node "$round/swipe.mjs" --prior
node "$round/swipe.mjs"
bash "$round/regression.sh"
export SGIT="$(command -v sgit)"
bash "$round/check.sh" --sgit
```

[Build](build.sh) checks input revisions and creates a new `round134/` with the existing vault-in-vault loader. For a subset, append `dev`, `dev-fallback`, `focus` or `focus-fallback` to either swipe command. [Regression](regression.sh) reuses the previous rotation test. Omit the export and flag for the offline [checks](check.sh) without SGit.

## Regression and proposal evidence

The revised builds passed 32 rotation, 64 reduced-height and 32 zoom checks. The round 8 fixture matched its recorded digest and both task records. All 148 Node tests and both eight-step practices passed.

The isolated SGit replay passed 20 reader sessions. The viewer withheld totals after one or two failed reads, reported zero for a genuinely empty listing and recovered both tasks on refresh. Both prior proposals were stale in each layout after evidence changed from r2 to r3 under **Confirm Monday**. Ten observations matched round 133 byte for byte. The offline report passed 40 comparisons, 16 unavailable cases and four keyboard checks.

## Independent follow-up

Open `round134/dev/exercise/crm-r3.html` offline. In **All files**, filter by **t-0042** and open result 33. Select **Simulate failed read**, then **Back**. Tap the file, align the button with the bottom of the screen and retry. Rotate to landscape and swipe up until the file moves out of view. When browser controls retract, check that the row you are reading stays in place. Return to the warning and check its spoken description. Repeat on the board layout.

Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080) pending independent review. No shared viewer edit or hosted save verification.
