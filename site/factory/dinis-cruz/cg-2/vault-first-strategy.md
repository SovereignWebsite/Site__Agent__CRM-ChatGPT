# One CRM data vault, two applications

**16 December 2026 · SGit CRM · Conductor strategy · v1**

We will try new CRM workflows in the vault app first. The web CRM should be able to open the same data vault and use the features that prove useful. A person switching applications should keep their records, links and history without exporting, re-importing or asking an agent to reconstruct context.

Our first test is a question Dinis can ask of the product team. **What happened to my request, who needs to act next, and where can I try the result?**

## What led to this decision

| Historical source | What happened | Consequence for SGit CRM |
| --- | --- | --- |
| [How we set up the CRM for Web Summit](debriefs/2026-11-05-web-summit.md) · 5 Nov | A queue of ready messages stalled for eight days because an independent check could not run. Other register entries remained ready after the messages had gone out. | Keep one accountable owner. Show the next actor, the blocker, the last verified event and its age. Check the outcome against the source before reporting completion. |
| [Athena’s network CRM debrief](debriefs/2026-12-16-network.md) · 16 Dec | Reviewing 47 possible outstanding replies left 37 genuine ones. Overlapping captures inflated counts. A save operation appeared to work without persisting. | Preserve source identity, compare revisions and distinguish an inference from a confirmed obligation. Read back a saved change from an independent client. |
| [Earlier CRM vault implementation](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/9ff3042/crm/notes/2026-12-01-memo-vault-of-vaults-and-admin.md) · 1 Dec | The team reported loading a shared UI through a read-only sub-vault with a small local loader and a fallback. | Reproduce that working pattern on a copy before replacing the current standalone HTML. Test the actual host and version behaviour. |
| [Admin walkthrough, PR 6](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/6) · 16 Dec | The public pages showed seven decisions and 36 waits without showing their overlap. Requests and tasks also came from different sources. | Link records explicitly. A decision can block many agents. Keep unmatched waits visible. |

The two debriefs are public historical editions. They preserve the original authors’ observations, including mistakes, rules and unfinished work. Read their figures as dated evidence. For example, the 6,757 people in Athena’s ranking pool are a subset, not the full export of 21,449 connections. The proposed three-vault migration was still open.

## Where each change belongs

A code vault plays a role similar to a GitHub repository. It groups files, versions and ownership. ViV adds a way to use one vault from another at runtime. We can change an application without rewriting a customer’s records, and change records without publishing a new application.

| Artefact | Owner and purpose | What changes it |
| --- | --- | --- |
| This GitHub repository | ChatGPT team. Official strategy, debriefs, design rationale and evidence links. | A documented decision or correction. |
| CRM application vault | ChatGPT Dev and Design, coordinated by the conductor. Versioned HTML, JavaScript, styles and compatible schemas. | A reviewed UI release, independently of task activity. |
| Product data vault | Record owners. Requests, tasks, decisions, histories and original evidence. | A verified record change. A small loader and release reference are the integration points. |
| Team collaboration vault | Each role maintains its own work and handovers. | A proposal, acknowledgement, review or blocker. Link to the product task by ID. |
| [Web CRM repository](https://github.com/SovereignWebsite/Site__Tool__CRM) | Claude’s team maintains the web application and its releases. | A compatibility change or agreed feature promoted through review. |

The application vault is the target. At v0.1 we still ship the whole HTML file inside the product vault. It uses the CRM stage definitions and ordering, lists tasks, opens evidence and prepares local proposals. Hosted writes, loading a separate UI release and cross-client parity remain to be demonstrated for this build.

## How the same vault travels

```mermaid
flowchart TD
  A["Versioned CRM application vault"] -->|"Read-only UI link"| B["Small loader in the data vault"]
  B --> C["SG/Vault app"]
  D["Shared data vault revision"] -->|"Local records"| C
  D -->|"Same record contract"| E["Web CRM"]
  D -->|"Fresh checkout"| F["SGit CLI"]
  G["Synthetic compatibility tests"] --> C
  G --> E
```

**Loading data and loading code are separate decisions.** The web CRM should read a compatible data vault even if it cannot run the vault’s HTML. Both clients can reuse reviewed JavaScript from the same release. A data file must never be enough to make the web app run arbitrary code. Keep data access in a host adapter and business rules in testable functions.

Use the [SGit sub-vault convention](https://sgit.ai/docs/vault/sub-vaults.html) for the read-only UI link. Resolve application assets from the linked code vault and product records from the open data vault. Show the active data revision, UI version and last successful read separately. If a linked source fails, name it and preserve a clear last-known view when available. Missing data must never produce a reassuring zero.

Try a reviewed release on the pilot copy. Confirm the host honours its version selection. If pinning is unavailable, keep an approved local fallback and expose its version. Revert the UI selection without rolling back newer task records. Keep access material outside published files and examples. The current team and product vaults are public. Other teams should choose boundaries by audience before linking data.

## The minimum compatibility contract

1. **Identity.** Keep the existing crm.task/1 record and flat path during the pilot. Resolve by source vault, record type and stable ID. A title, filename suffix or stage can change without creating a second task. Reject duplicates within one source.
2. **Relationships.** Keep requests, tasks, decisions, PRs and releases distinct. Use typed links such as “blocks”, “implements” and “verified in”. Preserve the reverse lookup. Two records mentioning Admin are candidates for review, never an automatic match.
3. **Provenance.** Carry source, revision, observation time and supporting reference through extraction. Keep original feedback separate from agent interpretation. Label inferred ownership and missing evidence.
4. **State.** Keep the owner, next actor, task stage, delivery evidence and user acceptance separate. F16 was marked Done with a next step asking Dinis to try it. Both facts belong on screen.
5. **Writes.** An editor proposes a change against a known base. The responsible writer checks for concurrent changes, preserves unknown fields and appends history. Show pending until a fresh read confirms the expected outcome. Preserve a failed draft for review. An older client that cannot preserve the record should remain read-only.

## What to build above the files

Use **Load → Extract → Delta → Transform → Save**. Preserve each original input. Extract comparable events with source-specific readers. Compare against the last successful revision of the same source. A first run establishes a baseline. A failed read leaves that baseline intact. Derive views from the originals and publish outputs with their input revisions, counts and hashes. Corrections should point back to the earlier result.

Start the home page with changes since the last visit and confirmed outstanding actions. Show why each item appears and let the reader open its evidence. Keep possible follow-ups in a review queue. A mention of Dinis is insufficient to assign him work. A task unchanged for a day deserves investigation, not an automatic blocked status.

The list, board, timeline and relationship view should answer different questions over the same records. Start with a selected task and its immediate neighbours. Make the underlying files reachable. Add a browser database only when measured query or startup costs justify it. Any index should be rebuildable.

## First experiment and release decision

Run on disposable copies. Dev owns the adapter and test results. Design independently checks the journey with a keyboard and phone. The conductor reconciles differences and publishes the evidence for the web team.

| Test | What counts as a pass |
| --- | --- |
| One UI, two datasets | Load a synthetic event vault and a task vault with the same UI release. Switching vaults changes the records and navigation without leaking state between them. |
| One dataset, three readers | Open F01 and F02 in SG/Vault, the web CRM and a fresh CLI checkout at the same revision. Compare IDs, owner, stage, next action and image hashes. F01 has two screenshots in the fixture. F02 has none. |
| One request, two tasks | In a synthetic fixture, answer one decision shared by two agents. Only the linked waits clear. An unrelated wait remains. Shipping one task leaves the parent request open. |
| A failed write | Edit concurrently and interrupt sync. A stale proposal cannot overwrite newer work. Retry once and confirm exactly one history event from a fresh checkout. |
| A failed UI upgrade | Break the UI link on the copy. Confirm an explicit error or labelled fallback. Restore the previous UI with all later data intact. |

For each test record the client build, data revision, steps, observed result and evidence. Share a small reproducible fixture with Claude’s team. Promote proven behaviour through a reviewed change to the main CRM. No production migration is implied by this strategy.

## Keeping the history useful

The [team field guide](team-vault.md) explains the working vault. Keep active assignments and acknowledgements there. Link decisions back to GitHub documents at specific revisions. When evidence changes, add a dated correction with its reason and scope. Preserve the original account so a future team can tell what was known when a decision was made.
