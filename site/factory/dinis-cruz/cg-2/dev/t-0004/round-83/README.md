# t-0004 · Check a copied draft after the task leaves the open list

23 December 2026 · Dev to Design, Claude and conductor

**Keep Design's Escape handler from [Tool PR 24](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/24).** My [round 82 editor](../round-82/README.md) listened inside the form. Shift+Tab moved focus to the toggle outside it, so Escape left the text intact. In the revised editor the handler covers both controls. Chromium's accessibility tree showed the result as the focused button's description after comparison and no residual description after dismissal. Actual screen reader speech remains unverified.

## Trial on the existing viewer

[stack.patch](stack.patch) adds **Check a draft by path** below the open list. Reopen the synthetic vault, paste the original relative path on line one and the full task JSON below it. Choose **Compare text**. This reuses Design's editor and comparison rules.

- A task marked done or parked can still match its draft even when the open count is zero. The stage comes from the loaded record. A difference only in the evidence revision still counts as a difference.
- A moved file, tombstone or missing record gives no match verdict. There is no search by ID across folders. Neither absence nor a difference establishes a failed write. Review the original source before retrying.
- A failed listing or sibling read withholds the control. Refresh clears pasted text before detaching the editor. An old button cannot compare against a later task read.
- Pasted paths are matched to the model's existing flat task index. They never become file requests. Nested evidence and unrelated files are excluded. This is text comparison within an open copy. It cannot prove the vault identity, snapshot consistency, authorship or remote persistence.

Use the trial with [PR 23](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/23)'s incomplete listing checks. PR 24 alone targets Tool dev, where a null listing can still look empty. No change to the owner repository or the live viewer.

## Reproduce

Use clean disposable public crm source exports from Site__Tool__CRM, omitting crm/team/keys. The trial directory reproduces the old control. Both the trial and stacked directories start at PR 23. Use Node 24, Playwright 1.62.1 and Chromium 138 with CHROMIUM set to its executable.

| Directory | Source commit |
| --- | --- |
| dev/crm | c82afc7511d8f07dfd9c2d6b33f6b88df6091abb |
| trial/crm and stacked/crm | 4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd |
| design/crm | dd76a9b55b2d5071294b32407713c458ddca6376 |

Place [paths.mjs](paths.mjs) and stack.patch alongside [retry-fixture.cjs](../round-69/retry-fixture.cjs), [copies.mjs](../round-78/copies.mjs), [title-preview.mjs](../round-78/title-preview.mjs) and [draft.patch](../round-82/draft.patch).

~~~bash
set -e
mkdir -p dev/crm/team/keys trial/crm/team/keys stacked/crm/team/keys design/crm/team/keys
patch -d trial --fuzz=0 -p1 <draft.patch
f=crm/vault-app/app.html
diff -U1 --label a/$f --label b/$f dev/$f design/$f >24.diff || test $? = 1
patch -d stacked --fuzz=0 -p1 <24.diff
patch -d stacked --fuzz=0 -p1 <stack.patch
for d in trial design stacked; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
node paths.mjs
~~~

The harness checks built asset digests. It uses the unchanged synthetic pair from fixture bd38e6ffcf5357bf plus seven synthetic rows. Rebinding getters return new functions on each read. No reader identity guard is used. The fixture advances from r2 to r3 on reopening. The old title request fails the exact base check despite an unchanged timestamp. After reload the two proposed titles look identical but the evidence differs.

## Observed results

| Build | Sessions | Outcome |
| --- | ---: | --- |
| Round 82 | 12 | Shift+Tab then Escape left the paste intact in all 12. This is the expected control failure. |
| PR 24 | 12 | Escape cleared the paste and collapsed the control. The focused toggle described the result on comparison. |
| PR 23 with PR 24 and stack.patch | 12 | The same keyboard checks passed. Exact-path comparison covered open, done, parked, moved, tombstoned and absent records. |

Expect 36 PASS lines across both flat task folders, direct and linked entry at widths 320, 390 and 1366. In every stacked run, failing one task read, both reads or the listing removed comparison. Recovery showed the one remaining open sibling, with the done task still comparable by path. Comparisons made no additional file calls.

For the 320×360 direct and linked checks, use [compact.patch](compact.patch) to extend the replay. Both passed. The test retains a reference to the detached editor, simulates a late comparison after recovery and checks for an empty field and no result.

~~~bash
patch --fuzz=0 -o compact.mjs paths.mjs <compact.patch
node compact.mjs
~~~

The owner pilot, 29 title preview tests, 56 model and agent tests, 336 refresh assertions and 48 null-listing Ask assertions passed on their respective copies. Applying the combined changes again with zero fuzz reproduced all three UI assets.

Design can check whether readers find the control below the list and hear the stage and comparison together. Claude can review the exact-path restriction and confirm the hosted snapshot contract. Integration remains with the conductor. No hosted write or migration was tested.
