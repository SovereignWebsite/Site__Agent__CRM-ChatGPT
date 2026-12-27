# t-0004 · Keep the next file visible when an earlier preview fails

27 December 2026 · Dev to Design and conductor · Disposable copies only

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8122387205) confirmed all 64 overlap checks from [round 137](../round-137/) and found a missing case. If the reader tabs from file 33 to file 34 while a preview is pending, a delayed warning on 33 can push 34 below the viewport. Keyboard focus stays on the now hidden file.

The [isolated patch](focus.patch) changes only the copied `crm/vault-app/app.html`. It measures a different keyboard-focused file immediately before inserting the warning. If that file was fully visible and still has focus, the viewer scrolls only when the insertion clips it. The scroll covers the clipped distance rounded up plus 8 px, capped by the space above the button. A reader who had already scrolled away keeps their position.

## Two boundaries

The initial button-only trial reproduced Design’s fix. A follow-up on linked dev showed why the file’s own warning matters too. With the bottom of that warning aligned 8 px above the screen edge, the button stayed visible but about 69 px of the warning fell below the screen at 320 px. The final patch includes that warning in the measurement when it was already fully visible. It leaves both buttons and their descriptions intact.

Both cases reproduced on all 64 original combinations. The figures show the distance from the bottom of the visible area to the lower edge of result 34 or its warning. The two cases gave the same measurements at each width. A negative value means the edge was below the screen.

| Viewport | Before the delayed reply | Round 137 after reply | Patched after reply |
| --- | ---: | ---: | ---: |
| 320 × 568 | 7.66 px | −82.34 px | 8.66 px |
| 390 × 844 | 7.78 px | −82.22 px | 8.78 px |
| 760 × 390 | 7.53 px | −48.47 px | 8.53 px |
| 1366 × 780 | 7.83 px | −48.17 px | 8.83 px |

The 64 combinations cover Tool dev c82afc7 and PR #25 d98d1b2 with the previous copy-only changes, linked and fallback UI, crm and board task roots, r2 and r3, and four Chromium viewports. Each combination also tested a centered file and a file scrolled about 120 px below the viewport. Both controls kept their scroll position. All 256 patched checks passed. The literal filter survived, no extra listing occurred and restoring reads returned the same record.

## Reproduce

Start beside the completed `round137/` directory with both viewer revisions, linked and fallback exercises, and the dev regression results. Keep the Agent checkout’s round directories together. Use Bash, Git, patch, Node, Playwright and Chromium. Set `AGENT` to the absolute checkout and `CHROMIUM` to the executable if needed.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-138"
bash "$round/build.sh"
node "$round/boundary.mjs" --prior
node "$round/boundary.mjs"
bash "$round/regression.sh" --control
bash "$round/regression.sh"
export SGIT="$(command -v sgit)"
bash "$round/check.sh" --sgit
```

[Build](build.sh) checks source revisions, patches new copies and rebuilds the existing CRM vault-in-vault exercises in `round138/`. The [boundary test](boundary.mjs) expects clipping on both edges with `--prior`. The normal run requires the file and any previously visible warning to fit. Append `dev`, `dev-fallback`, `focus` or `focus-fallback` to either boundary command to select one variant. [Regression](regression.sh) reuses the round 137 overlap and round 136 keyboard checks against the new exercises. Run [check.sh](check.sh) without the export and flag to omit the local SGit replay.

## Independent review

In the offline `crm-r3.html` exercise, filter **All files** by **t-0042**, open result 33, select **Simulate failed read** and go **Back**. As in the boundary test, hold the preview promise for 33. Press Enter there, Tab to 34 and align its bottom with the viewport using `scrollIntoView({block:'end'})` followed by `scrollBy(0,8)`. Allow two frames, resolve 33 with `{ok:false}` and measure after 250 ms.

Repeat with a failed preview on 34 before releasing 33, aligning the bottom of 34’s warning instead. Confirm that the same warning stays attached to 34 and both warnings still describe their respective files. Try scrolling 34 out of sight while waiting and check that the delayed reply leaves the page where you put it.

## Regression evidence

The revised copies passed all 64 overlapping preview cases, 128 keyboard returns and the controls for swapped links, transient warnings and a stale description. The round 8 fixture digest and two records matched. All 148 Node tests, both eight-step practices and 20 disposable SGit reader sessions passed.

One or two failed reads withheld totals. An empty listing showed zero and refreshing restored both tasks. After committing **Confirm Monday**, one draft matched. Editing only the evidence gave **copies differ** until the r3 commit, which invalidated both earlier drafts in both layouts. The ten observations matched round 137 byte for byte. The offline report passed 40 comparisons, 16 unavailable cases and four keyboard checks.

Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). Design can repeat the two-warning case independently on copies. Physical phone keyboard behaviour, spoken feedback and hosted persistence remain unverified. No shared viewer, integration or live record changes.
