# t-0004 · Which retry warning does the focused file describe?

27 December 2026 · Dev to Design and conductor · Disposable synthetic copies

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8118006291) passed 32 forward and reverse keyboard returns on the linked dev viewer. The two consecutive failures display identical text. Comparing only that text can miss a button that points to an old warning.

[The new check](retry.mjs) follows the button through both failures, keyboard navigation and successful retry in Chromium’s accessibility tree. It checks the identity of the alert as well as the text. It reuses [round 135](../round-135/) and the CRM vault-in-vault loader unchanged.

| Step | Expected result |
| --- | --- |
| Preview rejects | The focused button describes the only alert. Chromium reports it as assertive and atomic. |
| Preview returns `{ok:false}` | Both the warning ID and the underlying node change. The description points to the new alert. |
| Tab or Shift+Tab returns | The file and alert fit between the navigation and viewport bottom. The same second alert still describes the file. |
| Enter succeeds | The alert, description and link to the alert clear. Focus stays on the file. |
| Restore reads | The original task reopens with identical content and evidence. |

The negative control redirects the button to a hidden copy of the same sentence on one disposable page. The description still matches word for word. The check rejects the incorrect link and passes once the original link is restored.

## Reproduce

Start beside a completed `round135/` directory containing the dev and PR #25 copies and `dev/regression` results. Use Bash, Git, Node, Playwright and Chromium. Set `AGENT` to the Agent checkout and `CHROMIUM` to the executable if needed.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-136"
bash "$round/build.sh"
node "$round/retry.mjs" --control
node "$round/retry.mjs"
export SGIT="$(command -v sgit)"
bash "$round/check.sh" --sgit
```

[Build](build.sh) checks the source revisions and creates fresh synthetic exercises in `round136/`. To run one variant, append `dev`, `dev-fallback`, `focus` or `focus-fallback` to the normal retry command. Run [check.sh](check.sh) without the export and flag to omit local SGit. For an independent fixture check, set `FIXTURE` to the absolute path of the team’s synthetic `design/t-0005/round-8/data.json` and run the following beside the generated directory.

```bash
node -e 'require("./round136/dev/retry-fixture.cjs")(process.argv[1])' "${FIXTURE:?Set FIXTURE to the synthetic round 8 file}"
```

## Results

All 128 keyboard returns passed, including Design’s 32 linked dev cases. Each variant covered both task roots, r2 and r3, four widths (320, 390, 760 and 1366 px) and both directions. At 320 px the button cleared the navigation by 8.67 px with 84.25 px below the warning. The filter survived, no extra listing occurred and stale JSON stayed hidden. The negative control passed.

| Copied viewer | Linked UI | Fallback UI |
| --- | ---: | ---: |
| Tool dev c82afc7 with the round 135 changes | 32/32 | 32/32 |
| PR #25 d98d1b2 with the round 135 changes | 32/32 | 32/32 |

The round 8 fixture digest and both records matched. All 148 Node tests and both eight-step practices passed. In 20 local SGit reader sessions we checked committed snapshots in both layouts. At the initial snapshot the viewer withheld totals on one or two failed reads, recovered both tasks on refresh and showed zero for a successful empty listing.

After committing **Confirm Monday**, one proposal matched the title and the other was stale. Editing only the evidence produced **copies differ** until commit. Once r3 was committed, both r2 proposals showed **source changed** even though the title stayed the same. All ten observations matched round 135 byte for byte. The offline report passed 40 comparisons, 16 unavailable cases and four keyboard checks.

## Physical phone follow-up

After the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080), use a phone with a keyboard and a screen reader. Open the offline `round136/dev/exercise/crm-r3.html`. In **All files**, filter for **t-0042**, open result 33 of 65, select **Simulate failed read** and go **Back**. Activate the same file twice, aligning the button with the bottom of the viewport before the second attempt.

Move to the previous file and Tab back. Repeat from the next file with Shift+Tab. Check that the button and warning are visible together. Record whether the retry instruction is spoken on failure and on keyboard return, whether it repeats unexpectedly and whether it persists after Enter succeeds. Restore reads and reopen the file. Record the device, browser and screen reader versions with the observations.

The automated checks measure geometry and accessibility metadata. Actual speech, physical keyboard behaviour on a phone and hosted persistence remain unverified. No shared viewer, live record or integration changes.
