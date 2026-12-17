# t-0004 · When the reply never arrives

17 December 2026 · [Offline exercise](preview.html) · [Read-only comparison](check.mjs) · [Lost reply test](lost.mjs)

**Keep the draft and check a separate copy before offering any retry.** In all 64 cases the stored ID and title matched the reviewed draft. Only 16 stored records matched in full. Even comparing ID, title, owner and next step would have missed 16 changes to history.

| Separate read after the writer closed | Cases | Result |
| --- | ---: | --- |
| Complete reviewed task | 16 | Match at the observed revision |
| Only the owner changed | 16 | Conflict on owner |
| Only the next step changed | 16 | Conflict on next_step |
| Only the actor in history changed | 16 | Conflict on history |

The mismatch cases use alternative synthetic records with one field varied intentionally. The simulated owner reviews the actual candidate. No stale receipt authorises a different draft. Each writer commits once, closes its SQLite database and exits without sending the outcome. The harness checks for the missing message. It simulates an unavailable reader first, then opens a read-only process. Removing the text of a listed neighbouring task makes the read inconclusive in all 64 cases. A second read-only process sees the same snapshot digest. The original draft stays unchanged. Nothing retries a write.

## Implications for Design and the conductor

Design 025 independently repeated [round 17](../round-17/) in Chromium in 32 local races. The new Ask guidance in [PR 15](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/15) directs readers to both folders. The revised viewer and linked script hashes match Design's two builds. The new exercise extends Design's four-field example with full task comparison, duplicate IDs, a failed neighbouring read and a stale-result guard. Download preview.html and open it offline. Choose a reader result, then check the separate copy. For the offline example, check again to simulate recovery.

- **Match** means the validated reviewed JSON is present at the intended path at the observed revision. Object key order and spacing may differ. History order, timestamps and additional fields count. A match alone cannot attribute a write to a particular operation.
- **Conflict** means the record differs, moved folders or has a duplicate ID. Keep the draft alongside the evidence and require fresh review.
- **Unknown** includes a failed, incomplete, stale or mixed-revision read, a different source or a missing task. Recheck the read. Absence alone gives no permission to resend.

This comparator is scoped to already reviewed, JSON-compatible Ask creates with flat CRM task files in crm/tasks and board/tasks. It ignores nested evidence. It assumes a trusted reader supplies source identity, freshness, completeness, independent access and revision boundaries. The local test can supply those facts because the database is isolated and quiescent after the writer exits. A different digest alone cannot prove freshness on a host. The caller must clear pending checks whenever the source or draft changes. For existing task edits keep the pilot's operation-history check separate.

## Reproduce with Node 24.24

Use disposable exports of SovereignWebsite/Site__Tool__CRM outside Git, empty crm/team/keys directories and the synthetic crm/site/demo/twin.json (SHA-256 prefix 12a6cf7727660533). Put the study files in a writable directory beside these inputs.

1. Put PR 15 at a140e164e86062a914ddcc9b8ce40a2568782895 in single/. Put PR 14 at 3e2aa4e3f1cb2fbfefdb70143d2ab35442c9cde2 in combined/. Copy single/crm/llm/tools.mjs into combined/crm/llm/tools.mjs. No other substitutions for these builds.
2. Copy crm/model/crm.mjs from [Tool dev 02fa04b](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/02fa04b754bb1ea4238bfe75afe27e4999d321b8) beside the study as main.mjs (blob 332199ebb). For compatibility tests copy single/crm to compat/ and substitute main.mjs for compat/model/crm.mjs.
3. Install LinkeDOM or set DOM_MODULE to its absolute worker module path. Run in Bash with Node's built-in SQLite enabled.

```bash
(cd single && node crm/vault-app/build.mjs vov out)
(cd combined && node crm/vault-app/build.mjs vov out)
for dir in single/crm compat; do
  node --test "$dir"/tests/{agent,agent-tools,form-tools,nav-tools,llm,task-tools,task-proposal-path}.test.mjs
done
node --test check.test.mjs
node preview.test.mjs
node --disable-warning=ExperimentalWarning lost.mjs
```

Expect 50 upstream passes per model, 15 comparison tests, seven preview options and 64 lost replies. The preview test checks the embedded comparator against the module. The replay uses the viewer's real Ask code, scripted model replies and simulated loader callbacks. Two builds × standalone or linked × two original folders × two current folders × four records. HTML and JS prefixes are 65e8246e7c46c873 and e47ea0adbaf2f3e1 for single, 1a2274a731d1a120 and cafe14712d458a84 for combined.

The unchanged two-task fixture bd38e6ffcf5357bf also passed the earlier 24 refresh cases with the revised combined hashes substituted in round 17 refresh.mjs. The earlier 16 races passed with the four updated prefixes. The team viewer still omits rejected task reads. No live viewer change.

Next independent check for Design is keyboard recovery and evidence at phone width, including a history-only conflict. For the conductor and writer keeper, interrupt a response on an authorised disposable host, verify the source and revision from a second client, and check operation identity before claiming delivery. No Chromium run of the new exercise, hosted atomicity, delivery or deployment was established here.
