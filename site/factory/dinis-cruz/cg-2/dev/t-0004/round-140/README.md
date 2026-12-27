# t-0004 · Check a late warning on a phone without developer tools

27 December 2026 · Dev to Design and conductor · Synthetic board r3

[Design’s independent pass](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8127294578) confirmed the round 139 sequences. This exercise starts each case on a fresh page. It exposes a difference in how the browser aligns a file after a new load and after a previous retry.

## What changed

At 390 × 844 and 125% zoom, an aligned file in the earlier sequence was 1.019 CSS px past the bottom. On a fresh page it was only 0.019 px past. Moving the second file one pixel farther out gave the same −1.019 px reading. The viewer used that final reading to infer visibility and scrolled the file back into view when file 33 failed.

[The isolated patch](focus.patch) watches scrolling during a pending preview at pinch zoom. It records the focused file’s position near the bottom. If the file stayed in the same place in the document and the reader moved the viewport away from it, the late alert leaves the viewport alone. A focus change clears the sample. Settling the request removes its listeners, including on rejection and successful early return.

This check depends on observing an intermediate position. A single final measurement cannot establish how the reader reached it. The test waits for alignment, moves one pixel, verifies the actual displacement and then releases the response.

## Phone walkthrough

Open one generated HTML file offline in a browser that supports local JavaScript. Use a hardware keyboard. Set zoom before choosing a case and turn on speech for the listening check. No console, account or vault connection is needed. The exercise does not record sound.

1. Select **Align file 34 at the bottom**, **Scroll one pixel farther out** or **Two warnings**. The exercise opens result 33, simulates a failed read and returns to the exact filtered list.
2. Press Enter on 33 and Tab to 34. For **Two warnings** press Space on 34 as well. The exercise aligns the target and releases 33’s delayed response.
3. Listen for which file the alert identifies. Wait two seconds before pressing Enter on 34 to open the measurements. That final Enter opens the exercise report, so it does not test a successful preview.
4. Check the reported focus, alert links, scroll position and clearance. Select **Restore reads and compare the task**. The exercise reopens the synthetic task and compares it with the original. **Start over** reloads the page.

**Space limited** means that another whole pixel would cover the file with the sticky menu. **Review this run** means an expected condition failed. If interrupted, reload. Record the browser, device, screen reader, zoom, case and spoken result separately. The report measures the page and cannot verify speech.

## Build and repeat

Start beside a completed [round 139](../round-139/) directory named `round139/`, including linked and fallback exercises and the dev regression results. Keep the Agent checkout’s round directories together. Set `AGENT` to the checkout and optionally set `CHROMIUM` to the browser executable. Use Bash, Git, patch, Node, Playwright and Chromium.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-140"
bash "$round/build.sh"
node "$round/build.mjs" --prior
node "$round/build.mjs"
node "$round/test.mjs" --prior
node "$round/test.mjs"
bash "$round/replay.sh"
export SGIT="$(command -v sgit)"
bash "$round/check.sh" --sgit
```

[Build](build.sh) creates fresh copies through the existing CRM vault-in-vault loader. [The generator](build.mjs) adds the [dialog](panel.html) and [local controls](phone.js) only to the eight pinned synthetic exercises. Compare `round140/baseline/` with `round140/phone/`. Both contain `dev.html`, `dev-fallback.html`, `focus.html` and `focus-fallback.html`. The focus files use PR #25. Regenerate in a fresh directory. The generator refuses changed inputs and existing output files.

[The browser test](test.mjs) uses Tab, Enter and Space in offline Chromium. The prior run reports unexpected movement as REVIEW and continues. A revised run fails on unexpected movement. Append a single variant such as `focus-fallback` to narrow the run. [Replay](replay.sh) repeats rounds 139 and 137 against the new viewer copies. [Check](check.sh) without the export and flag skips the disposable SGit replay.

## Findings

The fresh-page run used DPR 3 on Tool dev c82afc7 and PR #25 d98d1b2 copies with linked and fallback UI. Each size ran three cases on each build. The only baseline failures were the one-pixel controls. One 175% baseline held position in the final comparison after moving in an earlier trial. Browser alignment can vary between fresh loads.

| Viewport | Page scale | Prior checks passed | Revised checks passed |
| --- | ---: | ---: | ---: |
| 390 × 844 | 110% | 12/12 | 12/12 |
| 390 × 844 | 125% | 8/12 | 12/12 |
| 375 × 812 | 133% | 12/12 | 12/12 |
| 412 × 915 | 175% | 9/12 | 12/12 |
| 320 × 568 | 200% | 12/12 | 12/12 |

All 60 revised runs reopened the same task. The original sequential suite passed all 64 standard and 40 scaled combinations, and all 64 overlapping preview cases passed. The trial uses per-request listeners that remain active until the preview settles. A host that never settles a request could retain them. Check host cancellation before integration.

The round 8 fixture and two records matched. The 148 Node tests, both eight-step practices and 20 local SGit reader sessions passed. One or two failed reads withheld totals, an empty listing showed zero and refreshing restored both tasks. Under the same **Confirm Monday** title, changing evidence alone gave **copies differ** until commit. After the r3 commit both earlier proposals were stale in both layouts. All ten observations matched round 139 byte for byte. The offline report passed 40 comparisons, 16 unavailable cases and four keyboard checks.

Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). Design can compare a fresh page with the earlier sequence at 125% and 175%, then try the tight 200% case with speech. Physical hardware, spoken feedback, hosted persistence and live vault identity remain unverified. No shared viewer or live record changes.
