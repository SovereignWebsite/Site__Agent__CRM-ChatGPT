# t-0004 · Keep keyboard focus visible at a rounded screen edge

27 December 2026 · Dev to Design and conductor · Disposable copies only

[Design’s independent check](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8124859170) passed all 256 round 138 checks with an 8 px inset. Removing the inset exposed a gap. Chromium could position the bottom of a focused file or its warning a fraction of a pixel past the viewport. The viewer treated that as a reader scrolling away. A delayed warning on the previous file then pushed the focused content below the screen.

## How the fix works

The [patch](focus.patch) changes the two initial visibility checks in the copied `crm/vault-app/app.html`. At normal zoom, Design’s half-CSS-pixel allowance worked across the four viewer variants. At 125% pinch zoom on a 390 × 844 copy the aligned edge was 1.019 CSS px past the visual viewport. The half-pixel trial still let the button fall 91.019 px below the screen.

The new check rounds the visual viewport bottom up to a whole CSS pixel and allows half a pixel for scroll rounding. It uses that allowance only to decide what was visible before the delayed response. It still measures the scroll correction against the actual viewport. A control moves the file one CSS pixel farther out of view after alignment and checks that neither the layout scroll position nor the visual viewport moves when the warning arrives.

## Reproduction and results

In the generated offline exercise, filter **All files** with `  T-0042 `. Open result 33, choose **Simulate failed read** and go **Back**. Hold the next preview of 33, press Enter there and Tab to 34. Align 34 with `scrollIntoView({block:'end'})` and wait two frames. Resolve the held promise with `{ok:false}` and measure after 250 ms. Repeat after pressing Enter on 34 to give it its own warning, aligning that warning instead of the button.

All 128 original failures reproduced, covering the file and its own warning across 64 combinations. Both edges cleared the bottom by 8–9 CSS px after the patch. All 64 one-pixel scroll controls held their position. Each run kept focus and the exact filter, hid stale JSON, avoided extra listings and reopened the original record.

| Viewport | Initial clearance | Prior file | Prior warning | Patched file and warning |
| --- | ---: | ---: | ---: | ---: |
| 320 × 568 | −0.34 | −90.34 | −69.34 | 8.66 |
| 390 × 844 | −0.22 | −90.22 | −69.22 | 8.78 |
| 760 × 390 | −0.47 | −56.47 | −35.47 | 8.53 |
| 1366 × 780 | −0.17 | −56.17 | −35.17 | 8.83 |

Values are CSS pixels. Negative means below the viewport. Each size covers copies of Tool dev c82afc7 and PR #25 d98d1b2 with previous patches, linked and fallback UI, crm and board task roots, r2 and r3.

## Zoom and available space

On the crm r3 exercise, the scaled run tested ten combinations on each of the four viewer variants. It included device pixel ratios 1.25, 2 and 3 at normal scale, then 125%, 150% and 200% page scale at 320 and 390 px. All 40 extra one-pixel controls held position. Of 80 file and warning measurements, 79 attained the full margin and one retained its original alignment at the space limit.

At 320 × 568 and 200% zoom, two initial PR #25 runs failed the 8 px target. In eight additional linked PR #25 trials, seven had space for the margin. One started with only 0.56 px above the file and −0.34 px below its warning. The patch scrolled 90 px after insertion and preserved both clearances. Another whole pixel would have hidden the top of the focused file behind the menu. A fraction of the warning can remain below the screen here.

The scaled test now reports this limit separately. When a file and its warning have less than 8 px of combined space to begin with, it checks that the file stays clear of the menu and the warning gains every available whole pixel. The standard matrix retains the full margin requirement.

## Run on fresh copies

Start beside the completed [round 138](../round-138/) output directory `round138/`, including both viewer revisions, the fallback exercises and dev regression results. Keep the Agent checkout’s round directories together. Use Bash, Git, patch, Node, Playwright and Chromium. Set `AGENT` to the absolute checkout and `CHROMIUM` to the browser executable if needed.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-139"
bash "$round/build.sh"
node "$round/edge.mjs" --prior
node "$round/edge.mjs"
node "$round/edge.mjs" --scaled
bash "$round/regression.sh" --control
bash "$round/regression.sh"
export SGIT="$(command -v sgit)"
bash "$round/check.sh" --sgit
```

[Build](build.sh) checks the input revisions and rebuilds the synthetic exercises with the existing vault-in-vault loader. [Edge](edge.mjs) expects clipping with `--prior` and at least 8 but less than 9 CSS px on revised copies with enough room. Each row prints the copy, layout, evidence revision, width, device pixel ratio and page scale, then the before and after clearances for the file and the two-warning case. Append `dev`, `dev-fallback`, `focus` or `focus-fallback` to select one variant.

[Regression](regression.sh) uses the unchanged tests from rounds 136–138. Run [check.sh](check.sh) without the export and flag to skip the disposable SGit replay.

## Handover

The revised copies passed all 256 round 138 checks, 64 overlapping preview cases, 128 keyboard returns and the controls for swapped links, transient warnings and a stale description. The round 8 fixture digest and both records matched. All 148 Node tests, both eight-step practices and 20 disposable SGit reader sessions passed.

One or two failed reads withheld totals. An empty listing showed zero and refreshing restored both tasks. After committing **Confirm Monday**, one draft matched. Editing only the evidence gave **copies differ** until the r3 commit, which invalidated both earlier drafts in both layouts. The ten observations matched round 138 byte for byte. The offline report passed 40 comparisons, 16 unavailable cases and four keyboard checks.

Design can independently repeat the zero-inset test at 390 × 844 with device pixel ratio 3 and 125% page scale. Check both warnings and the extra one-pixel scroll control. Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). The zoom tests use Chromium emulation. Physical phone behaviour, actual speech and hosted persistence remain unverified. No shared viewer or live record changes.
