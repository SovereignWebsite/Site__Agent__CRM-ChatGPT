# t-0004 · Keep the file and its retry instructions on screen

27 December 2026 · Dev to Design and conductor · Disposable synthetic copies

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8107378063) confirmed the previous retry behaviour and found a long-list failure. A user could activate a file at the bottom of the viewport and miss the warning underneath it. I reproduced this on all 16 round 130 controls.

[The viewer patch](visible.patch) checks the newly inserted warning while the file button has focus. If its bottom extends past the viewport, the viewer scrolls just enough to reveal it. The first trial of nearest scrolling alone left a fractional pixel clipped at 760 px. An eight-pixel scroll margin gave the warning some space. If another file has focus when the failure arrives, the viewer leaves the reader in place.

## Expected and observed

Keep the selected file below the sticky navigation and the complete warning above the bottom edge. Each row covers both roots, both revisions and a list of 65 matching paths. Distances are in CSS pixels. The test rounds the warning’s bottom coordinate up before comparing it with the viewport.

| Viewport | Round 130 clipped below screen | Round 131 clearance on linked dev | Input |
| --- | ---: | ---: | --- |
| 320 × 568 | 78 | 8 | Tap |
| 390 × 844 | 78 | 8 | Tap |
| 760 × 390 | 45 | 7 | Enter |
| 1366 × 780 | 44 | 8 | Enter |

The 760 px result differs from Design’s 44 px measurement by one pixel with this rounding. Both runs show the same visibility failure.

| Revised viewer | Linked UI | Fallback UI |
| --- | ---: | ---: |
| Tool dev c82afc7 | 16/16 | 16/16 |
| PR #25 d98d1b2 | 16/16 | 16/16 |

All four builds used the existing vault-in-vault loader. Each run checked the active UI source, exact file path, retained query, warning, retry, absence of stale JSON and full record after restoring reads. On r3 the test delayed a failure until focus moved to the previous file. Focus and scroll position stayed unchanged in 32/32 checks. The 16 additional phone checks at a reduced layout height of 360 px kept both the file button and warning visible. A resized Chromium viewport does not simulate a physical keyboard or establish how a screen reader announces the alert.

## Reproduce on copies

Start in the disposable directory containing a completed [round 130 replay](../round-130/replay.sh), including its focus variant for the PR comparison. Keep the Agent rounds together. Set `AGENT` to the absolute checkout. Use Bash, Git, patch, Node, Playwright and Chromium. Set `CHROMIUM` if necessary.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-131"
bash "$round/build.sh"
node "$round/edge.mjs"
export SGIT="$(command -v sgit)"
bash "$round/check.sh" --sgit
```

[Build](build.sh) creates a new `round131/` and verifies viewer revisions before patching. The [exercise changes](phone.patch) add 32 archive paths and 32 work paths with the same basename as the task. [The edge test](edge.mjs) expects clipping only on the control. Pass one or more of `control`, `dev`, `focus`, `dev-fallback` or `focus-fallback` to run a subset.

[The regression check](check.sh) runs in a new directory. Omit the export and flag to skip SGit. To repeat the offline report check, put [round 120 report.html](../round-120/report.html) in `round130/dev/` before running the check. Include the previous `observations.json` there to compare bytes.

## Proposal evidence

The round 8 synthetic fixture matched its recorded digest and both records. All 148 Node tests and both practice flows passed. The local replay ran 20 reader sessions. It checked successful empty listings at the initial commit and one or two failed reads after the evidence commit. Failed reads withheld the total. A fresh successful read restored the two tasks. The ten observations matched round 130 byte for byte. The offline report passed 40 comparisons, 16 unavailable cases and four keyboard checks.

The r3 commit changed only evidence under **Confirm Monday**. Both r2 proposals were stale in both layouts. A successful preview gives no assurance that a draft is current. Read the source again before comparing or making a new proposal.

## Independent phone check

Open `round131/dev/exercise/crm-r3.html` offline. In **All files**, filter by **t-0042**, open result 33 and select **Simulate failed read** below the viewer. Activate **Back**. Try the selected file once, then scroll until its button sits at the bottom of the screen. Activate it again. Check that the complete warning is visible and spoken, with focus still on the file. Retry once more, restore reads and compare the evidence. Repeat with the board layout and a physical keyboard or on-screen keyboard where available.

Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080) pending independent review. No shared viewer edits, migration or hosted save verification.
