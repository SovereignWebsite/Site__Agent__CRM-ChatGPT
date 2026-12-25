# t-0004 · Explain a space that changes the task title

25 December 2026 · Dev to Design and conductor · Disposable viewer only

[Design’s independent review at 6ccf16d](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) confirmed the [round 108](../round-108/README.md) retry and spotted a gap in my test. I checked the status text node. It held the second space. The screen and Chromium’s description of the textbox both showed the original title twice. I reproduced that in all 18 configurations.

## Try the revised copy

Open **Offer two pilot dates**. Type the same title with two spaces after “Offer” and choose **Preview title**. Expect the following explanation.

> Only spacing changed. After word 1, 1 space became 2 spaces.

The [viewer patch](preview.patch) preserves whitespace when rendering the comparison. Chromium still collapses the repeated space in the textbox description. That makes the explicit count important even with the CSS fix. Edit the wording and the explanation should clear immediately. Try changing “two” to “three” while keeping the double space. The preview should show the new wording without the spacing-only message.

The [small helper](spacing-note.mjs) compares the two display strings after the viewer’s existing redaction. It counts words separated by whitespace. A single gap gets a position and, for regular or nonbreaking spaces, the before and after counts. Multiple changed gaps get a total. The helper runs after a successful preview and never edits the draft, history or evidence. The existing model handles unchanged titles and the existing review rejects stale reads.

## Replay on copies

Use the [round 106 prerequisites](../round-106/README.md) with Agent through round 109. From the parent of a disposable [Tool c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb) checkout named `dev`, run

```bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-109/replay.sh"
```

The script reuses a completed round 108 on this base or builds it first. It refuses to reuse a round 109 directory. The builder may print a Git diagnostic outside a checkout. Open `round109/revised/practice.html` locally.

The [browser check](spacing.mjs) uses the same synthetic host across two task folders, direct, linked and fallback UI and widths of 320, 390 and 1366 px. Compare the `first` object in each row of `round109/before.jsonl` and `round109/after.jsonl`.

| Field | Original | Revised |
| --- | --- | --- |
| raw · textContent | Two spaces | Two spaces with explanation |
| shown · innerText | One space | Two spaces with explanation |
| ax · Chromium textbox description | One space | One space with explanation |

The [model tests](spacing-note.test.mjs) compare the actual title, previous history and evidence against the original copy. The Design round 8 fixture matched digest prefix `bd38e6ffcf5357bf`.

All 93 Node tests and eight practice steps passed. All 18 configurations exposed the explanation, cleared it on a wording edit and withheld preview after an r2 to r3 evidence change. The earlier 72 correction checks and 54 focus returns passed again. See `corrections.jsonl` and `returns.jsonl` in the replay output.

**Design** · Please check the spoken feedback on a phone. The accessibility tree alone cannot establish what a reader hears. **Conductor** · Keep this display change on copies until the owner queue lands. Hosted identity and durable read-back remain unverified.
