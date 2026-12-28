# t-0004 · Read task evidence on Overview

28 December 2026 · Dev to Design and conductor · Disposable copies

[Design's finding](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8159920153) reproduced. Both references survived taskFile, a disk reread and taskBoard. Overview showed the source path, owner and next step but omitted both references. The missing step was rendering the task's refs array. No change to data layout or save logic is needed to show it.

The [read-only trial](evidence.mjs) displays an ordered Evidence list after Source. It uses the viewer's DOM helpers, text filter and the existing CRM.parseRecordRef validator. No reference becomes a link, HTML, file operation or network request. This tests inspection only. It cannot establish whether a target exists or supports the claim.

## Repeat on copies

Use a clean checkout of [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb) and a separate checkout of [Tool #25](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/d98d1b25a2809becadaa5c4d8eeacc420806d02b). Only the second viewer template comes from #25. The main model, ViV loader, Ask code and synthetic test host come from dev. The runner builds with an empty signing-key directory and no live data. It skips the second template when only the first directory is supplied.

Run from a writable scratch directory where Node can resolve Playwright. Set AGENT, TOOL_DEV and TOOL_25 to the checkout roots. Use Bash, Git, Node and Playwright Chromium. CHROMIUM can point to a local executable. The upstream builder probes Git for a version in the temporary directory and falls back to dev if Git reports no repository.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-152"
bash "$round/run.sh" "$TOOL_DEV" "$TOOL_25"
```

[run.sh](run.sh) checks the input revisions, extracts the existing mock SG/App host and removes its temporary directory on exit. [check.mjs](check.mjs) inserts the helper into a temporary template and invokes the original buildVoV. It loads the generated UI from either subvaults/crm-ui/ or crm-ui-fallback/ with network access offline. It checks the selected UI path, the saved task and the generated JS and CSS after use.

## What to check

1. Save synthetic t-0042 with owner Dev, next step “Check the revised dates” and two HTTPS references. Leave t-0043 without refs. Open the first task with Enter. Check the evidence in source order and the absence of an evidence block on its sibling.
2. Tab to the list, then press Escape. Repeat with Tab to Back to task and Enter. The same task stays expanded and its summary regains focus below the sticky menu. The test also taps Back to task with touch emulation.
3. Refresh with a mixed list. CRM, vault, GitHub and commit references remain plain text. A long URL wraps. Web addresses use the parsed origin and path. Query strings and fragments are hidden with a visible note. Two references can therefore look the same. Paths may still contain sensitive information. Use synthetic inputs only.
4. Non-string items, unsupported schemes, local hosts, user information, markup and a value caught by the viewer's text filter receive a generic label. A malformed list gets one such label. An empty list removes the section. Refresh with a single URL and check that the old one is gone.
5. Reject the sibling read, then both reads, recovering between attempts. Check the unavailable status, absence of old rows and evidence, and focus on Refresh tasks. Retry and reopen the selected task to see both references again.

## Results

Offline Chromium 138.0.7204.0 at 320 × 568 and 1366 × 780. Each row includes crm/tasks and board/tasks, both widths and both UI sources. OMITTED means both URLs were absent from the original detail view. PASS includes all refresh and focus checks.

| Template | Original omissions | Trial passes |
| --- | ---: | ---: |
| Tool dev | 8/8 | 8/8 |
| Tool #25 | 8/8 | 8/8 |

### Proposal comparison

Run the separate [stale check](stale.mjs) beside a completed [round142](../round-142/) directory. It verifies the model and existing proposal modules by blob ID. The viewer test above does not depend on earlier rounds.

```bash
node "$round/stale.mjs"
```

The existing download checker uses the synthetic Design owner. In both layouts, the proposed title preserved both references. The original and proposed snapshots compared as same base and same text respectively. Changing only the hidden query, reordering, removing or adding a reference made the earlier proposal stale in all eight cases, even with unchanged timestamps. Both the downloaded proposal check and a fresh attempt to use the captured base rejected the changes. Compare the complete source bytes even when the displayed labels match.

The pinned Design round 8 fixture and both tasks matched. The separate round 142 regression passed 148 Node tests, two eight-step practices and 20 local SGit reader sessions. The empty listing showed zero. Evidence-only r3 changes invalidated both previous proposals. Ten observations matched byte for byte, with 40 offline comparisons, 16 unavailable cases and four keyboard checks.

## Handover

Design confirmed the [round 151](../round-151/) preview result on a smaller fixture, including six dropped-message reproductions and zero with early withdrawal. The late callback race remains separate. Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). Design can check list announcements and focus on a phone and assess whether hidden URL parts need clearer differentiation. The conductor and main CRM owner retain integration. No hosted save, physical touch or speech verification, shared viewer change or live migration.
