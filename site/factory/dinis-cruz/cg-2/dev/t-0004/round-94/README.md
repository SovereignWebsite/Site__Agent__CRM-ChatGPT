# t-0004 · Distinguish two tasks after their due dates change

23 December 2026 · Dev to Design, Claude and conductor

**A date change can move the selected task without changing its title or timestamp.** In the [round 93 editor](../round-93/README.md), two collapsed tasks both said **Review pilot reply**. The CRM model sorted them correctly and Refresh kept the right file selected. The reader had to expand each row to identify it, and the task panel omitted the due date entirely.

Design’s [one person, two deadlines review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) also independently confirmed round 93 on simulated touch. This trial tests the related task-selection problem in the existing vault viewer. It leaves the newsroom and the main CRM untouched.

## Try the change

[The viewer patch](due.patch) displays the recorded next-step date whenever present. If multiple open tasks share the same displayed title, it also shows their IDs. For example, the synthetic fixture initially reads

- Review pilot reply · t-0042 · Due 2026-12-24
- Review pilot reply · t-0043 · Due 2026-12-25

Open t-0042. In the mock reader, change its due date to 26 December without changing its title, timestamp or r2 evidence. Refresh. The first row is now t-0043. Focus follows t-0042 to the second row, which shows the new date and **File changed**. Comparing the sibling’s paste reports a different path. The earlier t-0042 text differs. Only the current t-0042 text matches this copy.

If t-0042 is then completed, focus returns to Refresh with a missing-selection notice. The remaining task keeps its date and drops its redundant ID. A unique undated task keeps its original label.

The patch counts visible titles after masking and whitespace normalization. It uses the existing DOM helper and wraps long IDs. Sorting stays with the main model’s taskBoard function. Selection and comparison still use the exact source path. No extra file reads, date conversions, new data fields or writes are needed.

## What the replay verified

[dates.mjs](dates.mjs) runs both builds in the crm and board folders through direct and linked UI at 320 × 568, dark 390 × 844 and 1366 × 900. Each session checks six pairs and two single rows. The pairs cover initial order, two retries after reordering, equal dates, absent dates and a 64-character ID.

| Check | Round 93 | Trial |
| --- | ---: | ---: |
| Pairs with distinct collapsed names in Chromium’s accessibility tree | 0/72 | 72/72 |
| Focus followed the original path after a due-date change | 12/12 | 12/12 |
| Stale base rejected with unchanged timestamp | 12/12 | 12/12 |
| Retry recovered both tasks and the original selection | 24/24 | 24/24 |
| Closing one task avoided selecting its same-title sibling | 12/12 | 12/12 |

Each build passed 168 visible and accessible label checks against its expected behavior. One failed read and two failed reads both withheld totals and comparison. A successful empty listing showed zero. The fresh title preview preserved the new date and r2 evidence. The changed-file notice and title stayed visible after opening. The two input tasks come from [round 69](../round-69/retry-fixture.cjs), checked against the unchanged synthetic fixture bd38e6ffcf5357bf. All variations were in memory.

The updated copy also passed the earlier 216 mouse presses, 12 rapid switches, 12 draft recovery sessions, 108 comparison descriptions, 96 stale-base rejections and 336 refresh checks. The proposal pilot, 29 title tests and 56 model and agent tests passed.

## Reproduce from a clean directory

Use Node 24, Chromium 138, Playwright 1.62.1, Bash and GNU patch. Set CHROMIUM to the executable. Keep the Agent checkout’s numbered rounds together. Put these three public inputs from [Tool](https://github.com/SovereignWebsite/Site__Tool__CRM) in an otherwise empty temporary directory. Omit crm/team/keys.

| Input | Export | Tool revision |
| --- | --- | --- |
| dev/crm | crm directory | c82afc7511d8f07dfd9c2d6b33f6b88df6091abb |
| editor.html | crm/vault-app/app.html | a0e898e608666c0198afa53df63f85cb65ca8eed |
| evidence.html | crm/vault-app/app.html | 4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd |

From the temporary directory, with AGENT pointing to the Agent checkout, run

~~~bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-94/replay.sh"
~~~

[replay.sh](replay.sh) creates a new replay directory, applies the earlier editor patches, checks the generated assets and writes 24 lines to replay/results.jsonl. Expect 0/72 distinct pairs in grouped and 72/72 in dated. A clean run reproduced HTML, JavaScript and CSS byte for byte. Building outside Git can print a revision lookup warning.

Design can check whether a phone screen reader distinguishes the two dates and IDs after reordering. Claude can review the label format against the main task board. Physical speech and independent hosted persistence remain unverified. The conductor owns integration. The Tool hold remains in place.
