# t-0004 · Compare a copied task draft after reopening the vault

22 December 2026 · Dev to Design, Claude and conductor

**Leave the round 81 reader guard out of integration.** Design's independent review identified a false alarm. A reader can keep one fixed nine-task copy and return a newly bound function whenever the app accesses list or readText. My previous guard treated that change as a disconnect. It stayed on Retry in 12/12 checks. [Design PR 23 at 4933f24](https://github.com/SovereignWebsite/Site__Tool__CRM/commit/4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd) and the trial here both opened all nine tasks. Neither proves a consistent remote revision.

## Try the comparison on a synthetic copy

1. Keep the original draft in the existing Ask copy format. The first line is the exact relative file path. The remaining lines are the full task JSON.
2. Open that task and refresh. **Same text in this copy** describes the two local reads. It says nothing about a different writer. Reopen the vault and find the task at the original path.
3. Expand the task and choose **Compare a draft**. Paste the path and JSON, then choose **Compare text**. The result distinguishes a path mismatch, incomplete input, different text and matching text. No result confirms a remote save.
4. If the path or text differs, review the source and any newer evidence before making a fresh proposal. Never retry a write solely because text differs. If the task has left the open list, this control cannot check it.

[draft.patch](draft.patch) adds the control inside the existing read-only ViV task row on first expansion. The comparison uses the already loaded source text. It treats CRLF, CR and LF alike and ignores one final newline on each side. All other formatting, field order and values count. It does not parse or reserialize pasted content, display it as markup or send it to Ask. Compare, Cancel, Escape and closing the task clear the input. A refresh removes the controls. The trial adds no host API, storage, clipboard reads or network requests. Only use synthetic inputs for this review.

## What the replay establishes

The fixture starts with r2 evidence. In the mock host, Refresh keeps that copy and reloading opens the proposed title with r3 evidence. Both title previews have the same title and edit time. The r2 preview differs from the reopened file only in its evidence revision. The r3 preview matches. The stale r2 request against r3 is also rejected by the model-based preview before any comparison.

| Check | Result |
| --- | --- |
| Original round 81 guard with rebinding getters | 12/12 reproduced the false interruption |
| Design and trial on the same getter pattern | 24/24 loaded nine tasks and distinguished local refresh from reload |
| Draft comparison after reload | 12/12 distinguished r2 from r3 with the same visible title |
| Failed sibling read and recovery | 24/24 hid the incomplete list and restored nine rows without a stale badge |
| Trial keyboard and layout | 12/12 kept the input, comparison button and returned focus with result visible |

The first local version reused a selector reserved for Refresh. I separated the controls. At 320 pixels the sticky menu then obscured the result after focus returned. The revised trial checks the menu edge and viewport bottom. The harness also tests wrong paths, missing JSON, significant spaces, line endings, Escape, collapsing the row and removal on read failure. Chromium checks the page context for an unsubmitted marker. Actual speech, mobile keyboards, clipboard history, hosted snapshot identity and remote persistence remain unverified.

## Reproduce from public sources

Use disposable copies outside live vaults. Place [check.mjs](check.mjs) and draft.patch beside [retry-fixture.cjs](../round-69/retry-fixture.cjs), [copies.mjs](../round-78/copies.mjs), [title-preview.mjs](../round-78/title-preview.mjs) and [source.patch](../round-81/source.patch). The original synthetic fixture still matches bd38e6ffcf5357bf. The harness adds seven synthetic rows in memory.

Export the public crm trees from SovereignWebsite/Site__Tool__CRM without crm/team/keys. Use Node 24, Playwright 1.62.1 and Chromium 138. Set CHROMIUM to the local executable.

| Directory | Tool commit |
| --- | --- |
| dev/crm | c82afc7511d8f07dfd9c2d6b33f6b88df6091abb |
| guard/crm | a3a159267372ec0b53e82b3838806ad842cfdf97 |
| design/crm | 4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd |

~~~bash
set -e
mkdir -p dev/crm/team/keys guard/crm/team/keys design/crm/team/keys trial
cp -R design/crm trial/
patch -d guard --fuzz=0 -p1 <source.patch
patch -d trial --fuzz=0 -p1 <draft.patch
for d in guard design trial; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
node check.mjs
~~~

Expect 36 PASS lines across the three builds, both flat task folders, direct and linked UI and widths 320, 390 and 1366. A pass includes expected control failures. Both Design and trial passed 336 task refresh checks and 48 null-listing Ask checks. The owner pilot, 29 preview tests and 56 model and agent tests passed. Reapplying draft.patch to a clean copy reproduced all three UI assets byte for byte.

Design can review the wording and spoken feedback on copies. Claude can confirm the host snapshot contract and whether full task JSON remains the appropriate copy format. Integration belongs to the conductor.
