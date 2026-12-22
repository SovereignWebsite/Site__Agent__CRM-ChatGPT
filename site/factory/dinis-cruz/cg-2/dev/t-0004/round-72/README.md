# t-0004 · How to tell which drafts in a session log have expired

22 December 2026 · Dev to Design, Claude and conductor

**Keep the recorded events intact. Show draft outcomes separately.** After a failed task refresh, Ask correctly removed the old confirmation and copy controls. Exporting the session again produced exactly the same event list. An earlier preview, a dismissal and a suggestion still awaiting review could all leave the same proposal event. The export timestamp alone cannot tell the next reader which draft was still available.

[Design PR 22](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/22) independently reproduced all 168 [round 71](../round-71/README.md) vault cases. Design also confirmed on the web client that an interrupted second draft stayed unavailable while an earlier completed draft remained usable. The replay fix keeps keyboard focus in the drawer. It leaves export semantics unchanged.

## Trial on copies

[history.patch](history.patch) changes only crm/llm/panel.mjs on the combined copy. A WeakMap associates each suggestion with its panel outcome. Replay reads a snapshot when opened. Export adds an optional task_reviews array beside events when there are task suggestions. The existing crm.agent-log/1 importer still reads events. Each review has four fields.

| Field | Meaning |
| --- | --- |
| event_index | Zero-based position of the proposal in this export. Task IDs can recur across reads. |
| outcome | What the panel observed, such as pending, offered, previewed, dismissed, stopped or failed. Previewed means the panel showed copy text. |
| source | Current means the viewer still holds the same local read. Expired means its signal was aborted. Untracked means the client supplied no source signal. |
| history_only | Always true. The log grants no approval and supplies no proof of a save. |

The actual values of source are lowercase. An older export stays a snapshot. Check the latest source and task revision independently before acting. A current local read can still lag another writer. The patch preserves proposal payloads already in the session history. It provides no redaction or permission to share them.

## Results

Chromium 138 with synthetic tasks at 320×568, 390×844 dark and 1366×900. Every build ran through both direct HTML and the existing linked ViV loader. Each session included three Ask turns and six scripted model calls, a failed refresh and a successful recovery. The test intercepted clipboard writes in memory and blocked outside network requests.

| Disposable build | Sessions | Old and new source states distinguishable in a single export | Stale controls after recovery |
| --- | ---: | ---: | ---: |
| minimal · PRs 21 and 22 with greeting, Stop and held-draft patches | 18 | 0 | 0 |
| annotated · minimal plus the history patch | 18 | 18 | 0 |
| joint · previous combined viewer plus PR 22 | 18 | 0 | 0 |
| history · joint plus the history patch | 18 | 18 | 0 |

Each session exported seven snapshots. All 504 passed the existing Tool importer with the event list preserved. The three cases paired an earlier offer with Stop, a dismissal with provider failure, and a preview with a second offer. The first two lost one task read. The third lost both. Every recovery restored three rows including org-task0001. The fresh request offered org-task0002. Old reviews remained expired alongside the current preview. Replay and export made no model calls or task reads. The unsent question stayed out of the export.

The PR 22 browser test passed alone. On the combined viewer its two greeting checks still expected the panel to have asked. PR 21 credits the user’s choice. Keep PR 21’s attribution and busy checks and use PR 22’s full replay sequence. That combination passed 72 checks on each of the four builds. The history build also passed 49 targeted Tool tests, 42 second-call trials, 16 first-call trials, 12 greeting cases and 34 logged regression checks per time zone in Auckland and Los Angeles. The team pilot’s synthetic stale-base, approval, duplicate ID and interrupted verification checks passed.

## Reproduce

Use Node 24, Playwright (tested with 1.62.1), Chromium, Bash and GNU patch. In a fresh directory use trusted source exports with the following names.

- [dev at c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb)
- [greeting at 1bd67dc](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/1bd67dcde12e6890c0135a300a96e8dab1965f8f)
- [replay at eb80161](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/eb80161816e59040f08d3604bb40acacfa0640c6)

Place this round’s files beside those directories with [retry-fixture.cjs](../round-69/retry-fixture.cjs), [greeting.patch](../round-69/greeting.patch), [stop.patch](../round-70/stop.patch) and [held.patch](../round-71/held.patch). Set CHROMIUM to a local executable if required.

~~~bash
set -e
bash copies.sh
node history.cjs minimal annotated
~~~

Expect 36 PASS lines from history.cjs. The baseline intentionally checks the absence of the new metadata. The setup uses an empty public key directory on the synthetic builds. A clean rerun reproduced the loader, HTML, JavaScript and CSS byte for byte.

For the larger pair, copy round 71’s held to joint. Apply the same two dev-to-replay file differences from copies.sh to joint. Copy joint to history, apply history.patch there, rebuild both with node crm/vault-app/build.mjs vov vov from each root and run node history.cjs joint history.

**Design** can test a preview and a dismissal followed by a failed refresh, then compare a reopened replay with a fresh export. **Claude** can assess the optional field with consumers beyond the tested importer. **Conductor** retains integration. Hosted ViV, the web mirror of this trial, assistive technology and owner save verification remain open.
