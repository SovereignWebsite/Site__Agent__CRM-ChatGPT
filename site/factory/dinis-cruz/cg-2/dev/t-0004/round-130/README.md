# t-0004 · Retry a file preview after a failed read

26 December 2026 · Dev to Design and conductor · Synthetic copies only

[Design’s review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8104636779) found that a file could remain listed after its read failed. Back returned to the correct file, but trying to open it again gave no feedback when the host declined preview. The [round 129](../round-129/) control reproduced the silence on rejection and on a negative reply in 32/32 sessions.

[The viewer change](preview.patch) keeps the file button focused and attaches a visible alert to it with `aria-describedby`.

> Preview unavailable. Activate this file again to retry.

Activating the same file clears the previous alert and requests a new preview. Each button tracks its latest request. A delayed response for a removed button or an earlier request cannot change the new result. The message omits host error details. A successful preview leaves the loaded record unchanged. Refresh the source before relying on it for a proposal.

## Host behaviour

The public [SG/App preview handler](https://github.com/the-cyber-boardroom/SGraph-AI__App__Send/blob/522192cdb262551bd495452b4503869ce306690c/sgraph_ai_app_send__ui__vault/v0/v0.2/v0.2.3/_common/js/components/app-shell/app-shell.js#L4371-L4391) replies with an object containing `ok: true`, path, type and byte count on success. The [command bridge](https://github.com/the-cyber-boardroom/SGraph-AI__App__Send/blob/522192cdb262551bd495452b4503869ce306690c/sgraph_ai_app_send__ui__vault/v0/v0.2/v0.2.3/_common/js/components/app-shell/app-shell.js#L3346-L3360) rejects unsuccessful replies. The Tool test host returns `{ok:true}`. We also injected resolved failures for compatibility. Whether the deployed host emits any of those forms remains unverified.

## Results on copies

Each column covers 32 keyboard sessions across both task roots, both evidence revisions, linked and fallback UI, and four viewport sizes. The PR copy includes the long next step. Counts refer to sessions, each of which runs all the indicated cases.

| What the [replay](preview.mjs) checked | Tool dev copy | PR #25 copy |
| --- | ---: | ---: |
| Rejection and synchronous exception each produced one alert | 32/32 | 32/32 |
| Resolved false, negative ok or success flag, and error object produced the same alert | 32/32 | 32/32 |
| Retry cleared the warning on success, with no stale JSON | 32/32 | 32/32 |
| Late failure after success and late success after failure preserved the newer outcome | 32/32 | 32/32 |
| Filtering out a pending file left focus on the filter with no stray warning | 32/32 | 32/32 |
| Fresh read restored the full expected record | 32/32 | 32/32 |

The literal filter, focus, warning position and request path were checked. A host that resolves without a value still receives no success or failure label. The patch does not handle an indefinitely pending request or establish that the host rendered its overlay.

The local SGit run used disposable commits. Before the evidence commit the working and committed copies differed. After the commit from r2 to r3 both earlier proposals showed **source changed** even though the title stayed **Confirm Monday**. Across both roots, the ten observations matched the earlier run byte for byte. The 20 local reader sessions, 40 comparisons, 16 unavailable cases, four keyboard passes, both practice flows and 148 Node tests passed.

## Reproduce

Start beside a completed [round 129 replay](../round-129/replay.sh) with its `round129/focus` variant for the PR comparison. Supply the absolute Agent checkout as `AGENT`. Use Bash, Git, patch, Node, Playwright and Chromium. Set `CHROMIUM` if the executable is outside the Playwright installation. Omit the export and `--sgit` for the offline checks.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-130"
export SGIT="$(command -v sgit)"
bash "$round/replay.sh" --sgit
cp "$round/exercise.mjs" round130/dev/
(cd round130/dev && node exercise.mjs)
```

[The replay script](replay.sh) checks the input revisions and creates a new `round130/` directory. The control expects silence. Check the three variant logs. To include the report check, put a copy of [round 120 report.html](../round-120/report.html) in `round129/dev/` before starting. For a direct byte comparison supply the previous `observations.json` there too.

## Independent check for Design

Open one of the four generated `round130/dev/exercise/` pages offline. The [exercise](exercise.mjs) adds controls only to the synthetic phone pages.

1. In **All files**, filter by `  T-0042 ` and open the record. Check the owner, next step and evidence under **Confirm Monday**.
2. Below the viewer, choose **Simulate failed read**. The JSON should disappear. Activate **Back** and check the filter and selected path.
3. Activate the file three times. The first preview rejects, the second resolves with a negative reply and the third simulates success. Expect one warning after each failure and none after success. Check that the reader announces the warning without moving focus.
4. Choose **Restore reads** and open the file. Compare the record with step 1. Repeat on the other revision.

The automated touch replay covered 320 × 568, 390 × 844, 760 × 390 and 1366 × 780. The four interactive exercises were checked separately at 390 × 844 in Chromium. Physical phones, speech and hosted save verification remain open.

Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). These experiments extend round 129 copies based on Tool dev c82afc7 and PR #25 d98d1b2. The shared viewer and live records are unchanged.
