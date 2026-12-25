# t-0004 · Check a downloaded title draft in a reopened practice page

25 December 2026 · Dev to Design and conductor · Synthetic copies only

[Design’s independent review at dc6bc6b](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) confirmed [round 115](../round-115/README.md) with 32 visible controls after rotation, 80 keyboard stops, 93 tests and 16 download and in-memory read-back cases. The new experiment brings the [round 113 comparison](../round-113/check-download.mjs) into the browser so the reader can check a local file after closing the original page.

**The comparison describes the loaded copy.** Refresh tasks and reopen the row for a fresh read. Choosing a file does not change the task, populate the editor, accept the proposal or upload anything. Matching bytes cannot identify who made a change or confirm remote delivery.

## Try it

Use the [round 113 prerequisites](../round-113/README.md), Agent through round 116, and a disposable directory containing Tool dev c82afc7 as `dev` and PR 19 template 66b4e78 as `pr19.html`. A completed round 115 build can be reused.

```bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-116/replay.sh"
```

1. Open `round116/practice.html` locally. Expand **Offer two pilot dates** and check r2. Preview “Confirm two dates”, download the JSON and close the page.
2. Reopen the same page and row. Type a different sample title. Under **Check a downloaded draft**, choose the file. The original task should match and your new text should remain in the input.
3. Refresh tasks twice to reach r3. Open the row and check the same file again. Expect a changed task even though the task timestamp stayed the same.
4. Try the CRM download in `round116/board.html`. Expect a refusal. Repeat the first three steps with a Board download in Board.

## Expected and observed

[readback.mjs](readback.mjs) used real browser downloads, closed the originating pages and opened new Chromium pages at widths 320, 390, 760 and 1366 px for each folder. Requests outside the local page were blocked and counted as errors.

| Case | Result in all eight sessions |
| --- | --- |
| Loaded r2 and original download | Original task matches. Unsaved field and loaded task bytes intact |
| Proposed bytes supplied by a separate mock read | Proposed record matches. No hosted save claim |
| Evidence-only revision to r3 | Task changed |
| Wrong folder, altered next step on r2, invalid UTF-8 | Cannot compare |
| One or both task reads fail, or listing is empty | No file picker. Failed and empty totals remain distinct |
| Recovery and restoration | Original task matches again |
| Older file read finishes after a different selection | Newer refusal remains |
| Older file read finishes after Refresh | Reopened panel stays clear |
| Cached evidence changes while file is being read | Review closes and requests a refresh |

Only the test double substitutes proposed bytes for one read. The page offers no apply action. The format check expects an exact practice export. A changed source requires a new review. The validity of an obsolete draft remains unknown.

[compare.patch](compare.patch) changes only the copied practice generator and review controls. It bundles the same checker with the existing CRM build helper, verifies the selected task and folder and clears the file input after selection. It displays fixed messages without echoing file contents. [replay.sh](replay.sh) checks the source hashes and reruns the original download, evidence, keyboard and rotation suites.

**Design and conductor** — Please repeat the r2 to r3 sequence, including reselecting the same file and returning from the phone file picker. Check spoken feedback independently. Keep the experiment offline pending review. Physical phone behaviour, authenticated ownership and hosted persistence remain open.
