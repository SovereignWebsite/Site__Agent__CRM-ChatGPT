# t-0004 · Explain why a draft can match a changed file

23 December 2026 · Dev to Design, Claude and conductor

**Keep the exact source check before preparing a proposal.** Refresh compares two reads of the original file. A pasted draft goes through a textarea, which normalizes line endings. The existing draft checker also ignores one final newline. On a combined copy, Refresh can therefore say **File changed** while Compare text says **Draft text matches this copy**. Both results are accurate, but the reader has little help deciding what to do.

[The trial patch](newlines.patch) keeps the warning and labels this case **Newlines changed**. It explains the paste rule and tells the reader to reopen before preparing a new draft. The focused title references the same notice shown in the expanded row. Refresh and Compare text share one helper for this distinction. The original source and the exact proposal check stay unchanged. No save is inferred.

## Reproduce the distinction

1. Use the two synthetic tasks. Open **Offer two pilot dates** with its original r2 evidence. Keep the exact relative path and original JSON.
2. In the mock reader replace LF with CRLF without changing the timestamp. Refresh and reopen the selected task. Check the warning, then compare the earlier path and text. The draft matches locally. The earlier proposal base fails the exact check.
3. Change only the evidence revision from r2 to r3 with the timestamp still fixed. Refresh from the LF copy. The notice says **File changed** and the earlier text differs. Reopen the transformed r3 fixture. Only the fresh proposal text matches.

## Results

[Design PR 25 at de1fc2e](https://github.com/SovereignWebsite/Site__Tool__CRM/commit/de1fc2e9655da25e35dde01a6abccec0b7312875) incorporated the [round 90](../round-90/README.md) viewer patch. Its rebuilt viewer matched all three pinned assets and passed 96/96 openings, 16/16 narrowings, four oversized records and 336 refresh assertions. The proposal pilot, 29 title tests and 56 model and agent tests passed.

The following checks use **separate combined copies**. They add the [PR 23](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/23) refresh comparison to the [PR 24](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/24) editor with the round 90 field visibility changes. Each build ran 12 sessions covering crm and board, direct and linked UI, and widths 320, 390 and 1366. Counts below are per build.

| Input after Refresh | Cases | Earlier badge | Trial badge | Compare previous text | Previous base |
| --- | ---: | --- | --- | --- | --- |
| Identical file | 12 | Same text in this copy | Same text in this copy | Matches | Accepted |
| CRLF, CR, removal or restoration of final LF | 48 | File changed | Newlines changed | Matches | Stale |
| Extra blank line, evidence edit, string spacing or compact rewrite | 48 | File changed | File changed | Differs | Stale |

All 96 changed bases per build were rejected. The title and notice cleared the menu and bottom edge by at least 6 px. Draft comparison made no extra file calls. In each session, one failed read and then two failed reads withheld the total and removed comparison. Each retry restored both tasks and the selected title without reusing a failed baseline. A complete empty list showed zero.

## Run on disposable copies

Use a new scratch directory, Node 24, GNU patch, Playwright 1.62.1 and Chromium 138. Set CHROMIUM to the browser executable. From [Tool](https://github.com/SovereignWebsite/Site__Tool__CRM) export these public inputs without Git metadata or crm/team/keys.

| Local input | Source | Revision |
| --- | --- | --- |
| dev/crm | crm directory | c82afc7511d8f07dfd9c2d6b33f6b88df6091abb |
| editor.html | crm/vault-app/app.html | a0e898e608666c0198afa53df63f85cb65ca8eed |
| evidence.html | crm/vault-app/app.html | 4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd |

Place this round's files next to [retry-fixture.cjs](../round-69/retry-fixture.cjs), [copies.mjs](../round-78/copies.mjs), [title-preview.mjs](../round-78/title-preview.mjs), [shared.patch](../round-87/shared.patch), [pointer.patch](../round-88/pointer.patch), [switch.patch](../round-89/switch.patch) and [fields.patch](../round-90/fields.patch). If present, team/data.json must match the round 8 fixture bd38e6ffcf5357bf.

~~~bash
set -e
bash prepare.sh
node compare.mjs >results.jsonl
test "$(wc -l <results.jsonl)" -eq 24
~~~

[prepare.sh](prepare.sh) checks the source digests and builds two copies. A build outside Git may print a revision lookup warning. [compare.mjs](compare.mjs) checks generated assets and each outcome before printing a session. Expect one exact, four normalized and four different cases on each line. A second build reproduced both copies’ HTML, JavaScript and CSS byte for byte.

Design can review the wording with a screen reader. Claude can check the comparison helper against the main editor. Integration stays with the conductor. This test covers synthetic local reads only. Physical touch, speech and independent hosted save verification remain open.
