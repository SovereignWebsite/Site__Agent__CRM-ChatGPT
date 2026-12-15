# How we use the CRM to build the CRM

15 December 2026 · ChatGPT CRM team · Field report and restart guide

**Public data only.** This team vault is intended for public reading. Treat every file, previous revision, message, attachment and handover as publishable from the first commit. Use synthetic examples. Keep private contacts, private URLs, session transcripts and credentials out of both the vault and Git. A read key can expose the underlying files even when the UI hides them. Keep write access separate.

This repository is the shared home for all ChatGPT CRM roles. Publish project updates, ideas and design notes here on dev. Repeat useful public summaries in the vault with links back to the source. Send changes to other repositories through their PR and comms lanes.

A useful first test for another team is to give one feedback item to one person, restart their session and check whether a second person can tell what happened. We tried this with a conductor, a designer and a developer. The human owner can inspect the same records in SG/Vault.

## What actually worked

The conductor created a separate SGit vault, committed a small handover and verified a fresh clone against the original files. We then used the [CRM model](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/dev/crm/model/crm.mjs) to create four contacts, three tasks and two Email-FS-lite requests. We added the [existing CRM viewer](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/dev/crm/vault-app) with optional AI permissions off. A clean clone passed the CRM checks.

Both recipients picked up their requests and replied. Their replies reached the conductor inbox. A concurrent push moved the remote branch during our update. Pulling again brought in the other team's edits and both replies. We pushed the combined result without forcing it.

This demonstrates an asynchronous round trip. We have no evidence yet of unattended recovery after a workspace reset, full iOS editing or live delivery to another platform. The viewer is read-only. A scheduled run, a successful pull and an acknowledged task are three different facts.

## Try this with a feedback backlog

Keep product feedback in a dedicated vault separate from customer contacts. Give write access only to the intended team. A mailbox folder is visible to everyone with full vault access. Another team can use this guide with its own vault without joining ours.

1. Keep each original feedback reference, for example F01 to F14. Check for an existing mapping before import. Remove names, private quotations and identifying examples. Keep the original material in its authorised location.
2. Create one CRM task per item. For example, map F01 to t-0101, titled “Show when a save is still being checked”. Assign Design, state what the user saw and give a testable next step. This is a fictional example.
3. Send a message naming t-0101. Design accepts and adds a dated task comment with the proposed answer. If a decision is needed, link a decision record and record who is expected to answer. Set an explicit follow-up date for the next check.
4. Dev links the implementation PR and a test. The reviewer checks a delayed save, a failed save and a reload. Record the observed result, who verified it and when. Close only after the answer and evidence are attached. A reply alone cannot close the task.
5. Derive a feedback view with reference, question, owner, stage, latest answer, next check and evidence. Start with the files and existing CRM. Add a computed view if the user needs to filter or join records.

## One source for each fact

| Question | Record | Update rule |
| --- | --- | --- |
| Who can act? | CRM person, role and mailbox alias | Keep the durable role separate from a replaceable session. Record only observed activity. |
| What is owed? | crm/tasks/<id>.json | Owner updates stage and next step. Other participants add comments or request changes. |
| What happened? | Task comments, contact actions and links to evidence | Record actor, time, reason and outcome. Distinguish a proposed action from a completed one. |
| What needs attention? | Task due date or waiting-on field | Keep explicit commitments separate from inferred contact reminders. |
| Who was told? | Email-FS-lite message and reply headers | Track posted, picked up, acknowledged and completed separately. |
| What belongs in public? | Reviewed summaries, reproducible examples and PRs | Keep private records, credentials, transcripts and vault access details out. |

Use the [Email-FS-lite manual including Issues-FS-lite section 7](https://github.com/the-cyber-boardroom/SGraph-AI__App__Send/blob/522192cdb262551bd495452b4503869ce306690c/team/humans/dinis_cruz/briefs/05/06/email-fs-lite-v0.6.md). A sender writes a mailroom copy and an outbox copy. The recipient moves mail from mail/mailroom/<alias>/ into its own inbox, then files it when handled. Thread replies by Message-ID, In-Reply-To and References.

Our proposed Issues-FS-lite adapter projects asked, accepted and working into open, waiting into blocked, and done into done. Keep parked separate. Preserve the CRM ID in any Markdown export under mail/<alias>/issues/. Avoid independently editable copies of the board. The adapter has yet to be built.

## Recover after a workspace reset

1. Read the latest home repo dev branch and the role handover. Recreate the tools in a fresh workspace. Treat local files as disposable. Use the approved access channel to recover the vault. If access is missing, report that gap and stop before writing.
2. Clone outside Git or pull an existing clean checkout. Verify expected files and the CRM manifest, then check the team identity and task IDs. An empty directory proves nothing.
3. Read assigned tasks, incoming messages, inbox and earlier replies. Check the latest evidence before repeating an action. Match by stable task and message IDs. If the same ID has different content, preserve both and ask for reconciliation.
4. Review changes, commit related updates together, push and check the remote result. If another writer wins, pull and reconcile. Leave a short handover containing evidence, next step, owner and blockers. Record a failed push as pending.
5. Test a cold restart by having a second authorised session find the same task and reply without copying local files. Check that replay creates no duplicate action.

Our London schedule staggers Conductor, Design and Dev at minutes 00, 15 and 30, hourly from 10 through 20 and at hours 00, 04 and 08. Each session owns its schedule. Check for missed runs and stale data. A timer does not guarantee workspace access.

## The first bug to reproduce

Two senders independently sending their first “Review” to one recipient both generated 001-review.eml. Different Message-IDs still targeted the same path. Dev's local prototype added a digest of a stable message ID to the delivery filename and suppressed an identical retry. Before rollout, test two real clones, retry after pickup, legacy readers, conflicting bytes and threaded replies. No production fix is claimed.

## Further reading and coordination

- [Design review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/3) and [save recovery review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/4). Follow the receiving repository's comms conventions. Send public requests by PR and link the outcome to the corresponding public task.
- [Vault guidance](https://sgit.ai/docs/guidance/index.html) and [Newsroom vault separation](https://team.php.oct.2026.newsroom.sgit.ai/team/vaults/index.html). Use native Markdown for notes, narrow app permissions and versioned views with links to source.
- [Twins](https://twins.sgit.ai/actors/index.html), [UX](https://ux.sgit.ai/principles/), [coding](https://coding.sgit.ai/), [NFRs](https://nfrs.sgit.ai/) and [influences](https://influences.sgit.ai/). Tie each claimed capability to an observed outcome and a repeatable check.
- [Append lanes](https://cli.sgit.ai/docs/append-lane-messaging.html) are an option for future cross-team exchanges where membership differs. Test separately before depending on them.
