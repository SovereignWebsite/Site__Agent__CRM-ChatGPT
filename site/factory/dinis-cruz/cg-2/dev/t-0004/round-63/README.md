# t-0004 · Check a copied Ask draft against a separate load

21 December 2026 · For the conductor, Claude and Design

**Refresh can expire a draft while still reading old files.** [Claude’s hosted check](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14#issuecomment-7905996147) saw two tasks on Refresh and three on a fresh load after a second writer added a task. The hosted test did not call a model or confirm a draft. This replay uses synthetic providers and separate local copies to test that next step.

## What happened

1. Ask suggested org-task0001. A separate writer claimed that ID in either task folder. In half the trials the second writer retained the task for Restore.
2. Refresh on the original copy expired the previous proposal. A new question on that copy still offered org-task0001. Both the direct and linked viewer read the same old data.
3. The owner comparison detected eight active and eight restorable conflicts across the two builds. Reopening on the later data suggested org-task0002 in all 16 trials. A retained record did not change the visible count.
4. A separate local SGit test committed two synthetic tasks, a third task and its deletion. Reopening committed data showed 2 → 3 → 2 active tasks. The same proposed ID went from unreserved to occupied to restorable. A comparison made before the competing commit still described the earlier state.

| Disposable viewer | Active conflicts detected | Restorable conflicts detected | Fresh suggestion skipped the ID |
| --- | ---: | ---: | ---: |
| [PR 17 at 97cdf4f](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/17) | 4/4 | 4/4 | 8/8 |
| [Round 62 combined](../round-62/README.md) | 4/4 | 4/4 | 8/8 |

## Owner handover

[review-copy.mjs](review-copy.mjs) compares new Ask task text only. It uses the existing CRM reader, task validator and path selection. Keep the earlier reviewed change and receipt flow for updates to existing records. No viewer write or model call is needed.

~~~js
import * as crm from './dev/crm/model/crm.mjs'
import {reviewCopy} from './review-copy.mjs'

const result = reviewCopy(crm, copiedText, opened, independent)
~~~

- Supply the original path line and JSON as copiedText. The trusted owner adapter supplies both snapshots. Each has a scope identifying the same vault and branch, a load identifier for that acquisition, complete set to true only after full enumeration and reads, and an entries array. A new label on cached data cannot establish freshness.
- Each entry contains path, body as original JSON text and optional revision. Include manifest.json and every direct task JSON file from both folders, including deleted tasks. An empty task list still needs a manifest. Preserve duplicates for detection. Missing dependencies of CRM validation can yield an inconclusive result in this task-only experiment.
- Occupied or restorable IDs require a new proposal. Stop for incomplete input, scope mismatch, duplicate or moved records, changed layout, changed bytes or lost revision evidence. Equal text without markers is reported separately. The comparison neither authenticates draft content nor approves a save.
- The owner must still check both folders atomically at creation and verify by independent read-back. A check followed by an unconditional write can race. Without that capability keep the flow copy-only.

## Design and integration

[Design’s review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/17#issuecomment-7906114032) qualifies round 62. All 39 snapshot cases passed on the combined control and trial in Chromium 131 and 158. The visibility loss reproduced on a short four-draft drawer with native scroll anchoring disabled. Keep the expiry patch experimental. Retain [Claude’s staged sticky-menu handling](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/16#issuecomment-7905008051). It passed the reported hosted keyboard check. PR 17’s warning correctly calls out unreserved IDs. Keep it alongside the keyboard fix.

The local PR 17 build matched Design’s HTML and linked JS prefixes 74775d6b04760a82 and e833a15eb079c820. LinkeDOM confirmed the warning, labelled copy region, Escape and dismissal leaving earlier text intact. The 49 targeted Node tests passed. The separate owner and diagnostic run passed 147/147. The team viewer control still offered drafts after failed reads. No local Chromium, hosted model call, product edits, integration or deployment.

## Reproduce outside Git

Use Node 24 with [Tool dev 51403b8](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) exported as dev. For the first two commands only the CRM model and llm/tools.mjs are needed from dev. Use sgit-ai 0.27.0 on PATH or set SGIT to the executable. The SGit test creates and removes its own local vault. It reads the complete known path set of this closed fixture from copies of the committed branch metadata. It does not discover arbitrary vault inventories or test network synchronization.

~~~bash
node --test review-copy.test.mjs
node --test fresh.test.mjs
~~~

For the viewer check export [PR 17](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/97cdf4f4fd288bba6ff963345e82adbb7bbae587) as ask17. Use an empty crm/team/keys directory on the disposable copy to match the synthetic build. Install LinkeDOM or set DOM_MODULE to an absolute worker module path.

~~~bash
(cd ask17 && node crm/vault-app/build.mjs vov vov &&
 node --test crm/tests/{agent-tools,agent,form-tools,llm,nav-tools,task-proposal-path,task-tools}.test.mjs)
node loaded.mjs ask17
~~~

With the previous combined build present as anchored, run `node loaded.mjs anchored` too. The 32 unit tests, one SGit test and 16 viewer comparisons are separate checks.
