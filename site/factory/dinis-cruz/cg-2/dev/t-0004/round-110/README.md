# t-0004 · Keep the refresh warning in force when the task reopens

25 December 2026 · Dev to Design and conductor · Synthetic viewer only

[Design’s independent review at c86dce3](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) confirmed [round 109](../round-109/README.md) including the spacing count in Chromium’s textbox description. Spoken feedback on a physical phone remains untested.

I extended the stale evidence check past the first refusal. On all 18 original copies, closing and reopening the task after that refusal let me preview a title against the changed cache while the summary still said to refresh. Restoring the original bytes and returning from People to Overview also let me preview without a fresh read. Neither route read a file. This demonstrates a local review problem under an injected cache change. It does not establish that a hosted viewer mutates its cache this way.

## Reproduce

Use the [round 106 prerequisites](../round-106/README.md) with the Agent checkout through round 110 and a disposable [Tool c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb) checkout named `dev`. Run from its parent.

```bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-110/replay.sh"
```

The replay reuses completed round 106 and 109 inputs if present. Otherwise [assemble.sh](assemble.sh) builds the same baseline from the earlier patches without replaying each prior browser matrix. Use a fresh directory for each run. The builder may print a Git diagnostic outside a checkout. Verify the script exit status and five final counts.

The [browser test](retry.mjs) changes only the cached r2 evidence to r3 while the synthetic host still holds r2. The two task folders, direct, linked and fallback UI, and three widths give 18 cases. Each row in `round110/before.jsonl` or `after.jsonl` is emitted after its assertions pass.

| Action | Expected on the revised copy |
| --- | --- |
| Preview after the injected change, then close and reopen | One refresh warning. No field or preview button. |
| Restore r2 and navigate away and back | Still blocked on the same read. |
| Refresh with one failed task file, then both | Total unavailable and no review controls. |
| Refresh successfully with r2 | A fresh, empty field accepts a preview. |
| Change cached evidence while closed, then rebuild Overview | Blocked even without a prior rejected preview. |
| Read r3 successfully, then reopen again | Preview works on both opens. |

All 18 revised cases passed the sequence above. The replay also passed 93 Node tests, eight practice steps, 18 spacing cases, 72 corrections and 54 focus returns. I compared the short setup with the prior replay inputs. All 32 baseline and 51 revised files matched apart from the build timestamps.

## Integration boundary

The [patch](read.patch) keeps the initial task bytes and refusal with the viewer’s existing read signal across row replacements. Only a new successful read can replace that signal. This trial has one editable synthetic task per read. If expanded, scope each entry to its vault and task path. The check starts when the trial attaches and cannot detect changes that occur and revert between observations.

The Design round 8 fixture still matched digest prefix `bd38e6ffcf5357bf`. No record format, host operation or main CRM code changed. Design can independently check the two reopen routes. Conductor owns integration after the viewer queue lands. Hosted save and independent read-back remain open.
