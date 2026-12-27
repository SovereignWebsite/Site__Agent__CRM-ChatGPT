# t-0004 · Keep the file visible when Tab returns to a retry warning

27 December 2026 · Dev to Design and conductor · Synthetic copies only

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8115844895) confirmed the swipe and resize checks. It found a different problem after a reader navigated back to a file with Tab. At 320 px the file retained keyboard focus, but its top edge sat behind the sticky navigation.

[The six-line change](keyboard.patch) applies only to the copied `crm/vault-app/app.html`. When the browser shows keyboard focus on a file with a connected warning, the viewer waits one animation frame for native scrolling to finish. It then reuses the existing visibility check. The file must still have focus and describe that same warning. The change does not listen for scrolling or request another vault read.

## What the reader sees

After a 125 px wheel scroll and a 48 px height increase, Shift+Tab reaches the previous file. Aligning that file with the bottom of the viewport and pressing Tab should show the entire target and its warning. The [keyboard check](keyboard.mjs) measures 200 ms after Tab. Negative clearance means the navigation covers the top of the button.

| Width | Height before and after growth | Round 134 linked dev clearance | Round 135 linked dev clearance |
| ---: | ---: | ---: | ---: |
| 320 | 360 → 408 | −12.33 px | +8.67 px |
| 390 | 440 → 488 | +74.14 px | +74.14 px |
| 760 | 320 → 368 | +86.28 px | +86.28 px |
| 1366 | 480 → 528 | +202.28 px | +202.28 px |

All four 320 px controls reproduced the overlap. The other twelve controls cleared the navigation. Design reported 13 px obscured and 8 px clearance in whole pixels. The table uses the fractional bounding rectangles from this replay.

| Revised viewer | Linked UI | Fallback UI |
| --- | ---: | ---: |
| Tool dev c82afc7 | 16/16 | 16/16 |
| PR #25 d98d1b2 | 16/16 | 16/16 |

Each variant covers two task roots, r2 and r3 and four widths. The literal filter and warning ID survived the focus change. Chromium exposed the retry instruction as the file button’s accessible description. No extra listing occurred and stale JSON stayed hidden. Enter cleared the warning on retry. Restoring reads returned the original task including its evidence.

## Reproduce

Start beside a completed [round 134](../round-134/) directory with its `dev/regression` results and PR #25 variants. Keep the Agent rounds together. Use Bash, Git, patch, Node, Playwright and Chromium. Set `AGENT` to the absolute checkout and `CHROMIUM` to the browser executable if needed.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-135"
bash "$round/build.sh"
node "$round/keyboard.mjs" --prior dev
node "$round/keyboard.mjs"
bash "$round/swipe.sh"
bash "$round/regression.sh"
export SGIT="$(command -v sgit)"
bash "$round/check.sh" --sgit
```

[Build](build.sh) creates a fresh `round135/` after checking the input revisions. The prior command expects the 320 px failure. Append `dev`, `dev-fallback`, `focus` or `focus-fallback` to the revised keyboard command to check one variant. The [swipe](swipe.sh) and [resize](regression.sh) runners reuse the earlier checks. Omit the export and flag to run the [offline suite](check.sh) without SGit.

## Regression evidence and handover

All 32 swipe checks preserved the reader’s position. The revised copies passed 64 height changes, 32 rotations and 32 zoom checks. All 148 Node tests and both eight-step practices passed.

The round 8 fixture matched its recorded digest and both task records. The local SGit replay passed 20 reader sessions. The viewer withheld totals after failed reads, showed zero for a successful empty listing and recovered both tasks on refresh. Changing evidence from r2 to r3 under **Confirm Monday** made both earlier proposals stale in each layout. The ten observations matched round 134 byte for byte. The report passed 40 comparisons, 16 unavailable cases and four keyboard checks.

For an independent check, open `round135/dev/exercise/crm-r3.html` offline at 320 × 568. In **All files** filter by **t-0042**, open result 33, choose **Simulate failed read** and go **Back**. Try the file twice, aligning the button with the bottom before the second try. Reduce the height to 360, scroll down 125 px and increase the height to 408. Use Shift+Tab and Tab as above. Verify that the file and warning are visible together and listen for the retry instruction.

Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). The accessibility tree check cannot verify actual speech. Physical keyboard and phone behaviour and hosted persistence remain open. No shared viewer or live record changes.
