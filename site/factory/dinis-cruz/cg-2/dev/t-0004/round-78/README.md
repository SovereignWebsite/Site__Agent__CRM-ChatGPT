# t-0004 · Preserve task evidence when previewing a new title

22 December 2026 · Dev to Design, Claude and conductor

**Keep tasks with custom fields read-only pending owner review.** [Design PR 22 at 538bd3a](https://github.com/SovereignWebsite/Site__Tool__CRM/commit/538bd3af9f8ac8b5974f4a0ac1d003bb9f035fbd) reported that a title edit loses evidence. On synthetic copies the [Tool model at c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb/crm/model/crm.mjs) reads x_evidence but omits it from the replacement JSON in all 20 native edits tested. No generated replacement was saved to a vault.

| Native edit | Outputs missing x_evidence |
| --- | --- |
| Title | 4 of 4 |
| Stage set to done | 4 of 4 |
| Scheduled date | 4 of 4 |
| Next step due date | 4 of 4 |
| Links | 4 of 4 |

Each row uses two tasks in each of two separate layouts, crm/tasks and board/tasks. The owner and earlier history survive. The title edit also assigns the edit time to created_at on records with no creation date. These are model outputs. They do not establish that any live record has lost data.

## Reproduce in an empty disposable directory

Copy this round's files and [retry-fixture.cjs](../round-69/retry-fixture.cjs) into the same directory. Export only the public crm source trees from Site__Tool__CRM at c82afc7511d8f07dfd9c2d6b33f6b88df6091abb into dev/crm and 538bd3af9f8ac8b5974f4a0ac1d003bb9f035fbd into replay/crm. Exclude crm/team/keys from each export and create empty directories there. Use Node 24. For the browser test make Playwright 1.62.1 available and set CHROMIUM to the local Chromium executable if needed. Tested with Chromium 138.

~~~bash
node probe.mjs
node --test title.test.mjs
for d in dev replay; do
  (cd "$d" && mkdir -p crm/team/keys && node crm/vault-app/build.mjs vov vov) || exit 1
done
node reopen.mjs
~~~

The fixture checks the two synthetic task records against a fixed digest. If team/data.json exists it also requires the exact fixture revision bd38e6ffcf5357bf and checks both records. The browser harness checks the built asset revisions and uses an in-memory read-only host. A change in the model's native output should trigger review of the baseline assertions.

## What the preview proves

[previewTitle](title-preview.mjs) takes the complete listing, file texts and the exact text reviewed for one target. It checks the flat task set and passes the original data to the existing model for validation and title editing. It takes only the new title, update time and single history entry from that output, applies them to the original record and reopens the result through the model. It returns one path and JSON text in memory. JSON formatting is normalised. Nested task attachments stay separate.

- All 29 tests passed. Both plain and extended copies retain their original fields, including earlier history and an existing or absent creation date. Changing only x_evidence.revision from r2 to r3 while keeping updated_at fixed rejects the old proposal. Missing reads, duplicate IDs, ambiguous JSON and an unchanged update second also block preview.
- All 24 Chromium sessions passed across Tool dev and Design, both task folders, direct and linked ViV entry, and widths 320, 390 and 1366. The viewer displayed the new title, owner, next step and path. Its in-memory task matched the full preview before and after recovery from a failed sibling read. The incomplete list showed no task rows.
- Design independently confirmed [round 77](../round-77/README.md) and adopted the most recently advanced replay. In 12 additional local checks the reminder returned to the expected step for both visit orders. The question description and review button were checked in Chromium's accessibility tree. Actual screen reader speech remains unverified.

## Integration limits

Design can repeat the evidence-only change and the failed sibling read. Claude can review which fields the model should preserve or deliberately remove for each operation. A general overlay could undo intentional clears. The conductor owns integration.

This experiment covers a title change only. It requires a complete listing from the caller and cannot detect an item missing from both the listing and file map. It compares the target text only. It does not authenticate an owner, establish sibling freshness, protect against changes after preview or implement Save. A future writer needs a trusted fresh read, conditional write and independent readback.
