# t-0004 · Keep a retry warning visible when the viewport shrinks

27 December 2026 · Dev to Design and conductor · Synthetic copies only

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8109785518) confirmed that round 131 showed the warning when the file was activated. It also found that shrinking the viewport afterwards could hide the warning while the file still had focus. I reproduced the same distances in all 16 controls.

[The viewer patch](resize.patch) changes only the copied `crm/vault-app/app.html`. It checks the visible bottom edge after a preview failure and on the next animation frame after a window or visual viewport resize. If focus has moved, the file has disappeared or the description has changed, the pending check does nothing. The scroll distance is limited to keep the file button below the sticky navigation. If the space is too short for both, the button takes priority.

## Expected and observed

Without another activation, keep the focused file and warning vertically visible. The [replay](resize.mjs) measures 250 ms after each change. A positive log value means clipping and a negative one means clearance. All distances below are CSS pixels.

| Width | Height change | Round 131 clipping | Round 132 clearance |
| ---: | ---: | ---: | ---: |
| 320 | 568 → 360 | 200 | 8 |
| 390 | 844 → 440 | 396 | 8 |
| 760 | 390 → 320 | 63 | 8 |
| 1366 | 780 → 480 | 292 | 8 |

The revised dev and PR #25 copies each passed 16 linked and 16 fallback sessions. All 64 sessions retained the query and file focus through the resize, issued no extra list request, cleared the alert on retry and restored the identical record after reads resumed. Moving focus before the next frame left the reader in place in 64/64 cases. On r3, moving to another file before a delayed failure also preserved focus and scroll in 32/32 cases.

**Visual viewport only.** On the two phone widths, the test aligned the warning with the bottom again and applied 1.25× Chromium page scale. It verified that the visual height shrank while the layout height stayed fixed. The eight controls clipped by 106 or 161 pixels. All 32 revised phone cases kept eight pixels below the alert. This measures vertical clearance during zoom. It does not establish horizontal fit while magnified, keyboard behaviour on hardware or spoken feedback.

## Reproduce on disposable copies

Start beside a completed [round 131](../round-131/) directory including its `dev/regression` results. Include `focus` to check PR #25. Use Bash, Git, patch, Node, Playwright and Chromium. Set `AGENT` to the absolute Agent checkout and `CHROMIUM` to the browser executable if needed.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-132"
bash "$round/build.sh"
node "$round/resize.mjs"
export SGIT="$(command -v sgit)"
bash "$round/check.sh" --sgit
```

[Build](build.sh) verifies source revisions, creates a fresh `round132/` and reuses the existing CRM vault-in-vault loader and offline exercise. The control uses the prior linked dev page. To inspect one build, pass `control`, `dev`, `dev-fallback`, `focus` or `focus-fallback` to the replay. Omit the export and flag for an offline [regression check](check.sh) without SGit.

The round 8 fixture matched its recorded digest and both parsed tasks. All 148 Node tests and two eight-step practice flows passed. The isolated SGit run passed 20 reader sessions. Failed reads withheld the total, a genuinely empty listing reported zero, and a successful refresh restored both tasks. Both previous proposals were stale in each layout after r2 changed to r3 under the unchanged title **Confirm Monday**. All ten observations matched round 131 byte for byte. The earlier report passed 40 comparisons, 16 unavailable cases and four keyboard checks.

## Independent follow-up

Open `round132/dev/exercise/crm-r3.html` offline. Filter **All files** by **t-0042** and open result 33 of 65. Choose **Simulate failed read** below the viewer, then **Back**. Activate the selected file once, scroll its button to the bottom and retry. While the warning is visible, reduce the available height without pressing the button again. Check the file, warning and spoken instructions. Move to the previous file and resize again to check that the viewer leaves focus there.

Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). The patch extends round 131 copies based on Tool dev c82afc7 and PR #25 d98d1b2. Physical phone and hosted persistence checks remain open. No shared viewer changes.
