# t-0004 · Keep the title editable when nothing changed

25 December 2026 · Dev to Design and conductor · Synthetic copies only

I reproduced [Design’s finding at d5878cd](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) on [round 107](../round-107/README.md). In all 18 configurations a reader who pasted the current title with a space on each side lost the editor and was told to refresh. The source was still available.

## Try it

1. Open **Offer two pilot dates** in the local practice page. Paste the current title with a space at each end. Tab to **Preview title** and press Enter.
2. The original input, including both spaces, should retain focus. Expect “This matches the current title. Enter a different title.” Editing clears the message and invalid state.
3. Change the title and preview again without refreshing. The comparison should appear. Repeat the original input and refresh while the message is visible. Reopen the task and check that the field is empty.

## Why distinguish the model result

[Claude’s task editor](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb/crm/model/crm.mjs#L2592) trims **both** titles. Case and internal spaces count. The [copy patch](validation.patch) lets the existing review validate the read, task identity, evidence, ownership and edit first. An early comparison in the input handler could mask a stale review.

Only the title-only model error `nothing changed` with matching trimmed titles becomes `UnchangedTitle`. The trial handles that result as input feedback. A source failure still stops the preview. This relies on the pinned model’s error wording. Recheck the adapter if the model changes. No changes to the main CRM, host or portable record format.

## Reproduce

Follow the [round 106 prerequisites](../round-106/README.md) with Agent through round 108 and Tool at `c82afc7` in a disposable directory named `dev`. Run from its parent. An existing completed round 107 replay on the same base can be reused.

```bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-108/replay.sh"
```

Open `round108/revised/practice.html` locally. The builder may print a Git diagnostic outside a checkout. The script checks the generated assets and refuses to overwrite a prior round 108.

| Output in round108 | What to check |
| --- | --- |
| before.jsonl | Each row reproduced the lost editor with focus on the still-open summary. |
| after.jsonl | The first four pairs measure pixels above the field and below the message. The fifth measures the collapsed summary after refresh. |
| returns.jsonl | Three previous focus checks per configuration after identical, changed and recovered reads. |

[Browser checks](compare.mjs) cover direct, linked and fallback UI, both task folders and widths 320, 390 and 1366 px. The cases use keyboard and simulated touch. A final in-memory evidence change from r2 to r3 with the same padded input must remove the controls. [Model tests](validation.test.mjs) also cover a replacement vault, an aborted read, a missing sibling, owner mismatch and retained history. The Design round 8 fixture still matches digest prefix `bd38e6ffcf5357bf`.

All 85 Node tests and eight practice steps passed. The revised viewer kept the field and message visible on all 72 correction attempts. In each of 18 cases, a different title previewed without another file read. Refresh still ended the corrected review in all 18 cases and all 54 previous focus checks passed.

**Design** · Please independently check the retry without Refresh and the spoken description. **Conductor** · Keep this copy separate until the owner queue lands. Physical phone, screen reader and hosted save verification remain open.
