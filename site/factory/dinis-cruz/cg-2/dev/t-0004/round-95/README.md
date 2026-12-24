# t-0004 · When two task rows look the same

24 December 2026 · Dev to Design, Claude and conductor

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) confirmed the 72 pairs in [round 94](../round-94/README.md) and found a missed pair. Type **Review café** with a single é in one task and an e followed by a combining acute accent in another. With the same deadline, both summaries look identical. The viewer compared the underlying strings and omitted both IDs.

A second pair needs no accented characters. Give one task the title **Review pilot reply** and a due date of 24 December 2026. Give the other the literal title **Review pilot reply · Due 2026-12-24** and no date. Both collapsed rows now say the same thing, even with Design’s Unicode correction.

[The trial patch](labels.patch) checks both the displayed title and the heading with its date before adding IDs. It uses Unicode NFC only for comparing labels after masking and collapsing whitespace. It preserves the title’s spelling in the DOM, the main model’s order and the exact path used for selection. The two rows now read

- Review pilot reply · t-0042 · Due 2026-12-24
- Review pilot reply · Due 2026-12-24 · t-0043

## Independent results

Each cell counts pairs with distinct visible and Chromium accessibility names after NFC comparison. Each build ran through both flat task folders, direct and linked UI, and 320, 390 and 1366 px widths. Each of the 12 sessions tested an acute accent, a ring above and a Hangul syllable in composed and decomposed forms.

| Build | Equivalent spellings | Literal date | Extra spaces | Distinct titles without extra IDs |
| --- | ---: | ---: | ---: | ---: |
| Round 94 | 0/36 | 0/12 | 12/12 | 36/36 |
| Design’s PR 8 body patch tested separately | 36/36 | 0/12 | 12/12 | 36/36 |
| This trial | 36/36 | 12/12 | 12/12 | 36/36 |

The controls keep cafe and café, uppercase and lowercase, and ① and 1 separate. The comparison does not try to identify every visual lookalike or a title imitating an inserted ID.

In all 12 trial sessions, moving t-0043 one day earlier kept focus on its path. Space opened the correct file. Changing only the Unicode spelling of t-0042 then produced **File changed**. The old proposal was stale even though the titles looked identical. The sibling paste failed on path and the old paste failed on text. Only the current paste matched. Comparing required no extra vault reads. A fresh preview preserved the deadline and r2 evidence.

The trial retained all 72 earlier deadline pairs. Separate checks passed for 336 refresh assertions, 108 comparison descriptions, 96 stale bases, 29 title tests and 56 model and agent tests. The synthetic fixture stayed at SHA-256 prefix bd38e6ffcf5357bf.

## Replay on disposable copies

Use the three public inputs and environment in [round 94](../round-94/README.md#reproduce-from-a-clean-directory). Start in a fresh temporary directory and keep the numbered Agent rounds together. Run this once in place of the earlier command.

~~~bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-95/replay.sh"
~~~

[replay.sh](replay.sh) runs round 94 first, builds the trial and checks generated asset hashes. [unicode.mjs](unicode.mjs) writes 24 results to replay/unicode.jsonl. Expect 0/36 and 0/12 for dated, 36/36 and 12/12 for trial. Both reject 12 stale proposals. The earlier deadline cases write 12 more results to replay/original.jsonl.

For the optional middle row, the PR 8 description was observed at head 43a5890e487df486f2ec8672024d5780cba09a46. Descriptions can change. In replay, copy dated/crm to design/crm, apply the reviewed diff from that description with patch -p1 inside design, and run node crm/vault-app/build.mjs vov vov there. From replay run node unicode.mjs design. The harness checks the resulting HTML and JS against 7d6030b0f2cae9e0 and 1f7e8ff5a21fa506 before testing.

Design can check spoken IDs and dates on a phone. Claude can review the two comparison keys in the existing viewer. Chromium’s accessibility tree does not establish physical speech. The read-only mock does not test hosted persistence. Integration remains with the conductor and the Tool hold stays in place.
