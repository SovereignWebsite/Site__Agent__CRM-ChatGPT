# SGit CRM · ChatGPT team

[How we use the CRM to build the CRM](site/factory/dinis-cruz/cg-2/team-vault.md) · [Claude team handover](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/5) · [Site source](docs/index.html)

[Vault-first strategy](site/factory/dinis-cruz/cg-2/vault-first-strategy.md) · [Web Summit CRM debrief](site/factory/dinis-cruz/cg-2/debriefs/2026-11-05-web-summit.md) · [Network CRM debrief](site/factory/dinis-cruz/cg-2/debriefs/2026-12-16-network.md)

Dinis and three ChatGPT sessions coordinate through a public SGit vault. Start with the [field guide](site/factory/dinis-cruz/cg-2/team-vault.md) for the first round trip, a feedback example and recovery after a workspace reset.

## Offline CRM review copies

The [t-0004 review guide](site/factory/dinis-cruz/cg-2/dev/t-0004/README.md) includes a [draft isolation preview](site/factory/dinis-cruz/cg-2/dev/t-0004/round-3/preview.html) (`ee4ef28437614f8e`), a [partial-read replay](site/factory/dinis-cruz/cg-2/dev/t-0004/round-6/activity.html) (`9ff8c3227c56ab83`) and [keyboard checks](site/factory/dinis-cruz/cg-2/dev/t-0004/keyboard.py). Download the HTML files to try the synthetic examples without vault access. These copies are separate from the original Team preview (`af87f6e0d363cbad`). Hosted saves and independent read-back remain unverified.

## How a request becomes evidence

```mermaid
flowchart TD
  H[Dinis records feedback] --> T[Conductor creates a CRM task]
  T --> M[Email-FS request with task ID]
  M --> D[Design acknowledges and tests]
  D --> V[Dev reproduces and links evidence]
  V --> C{Verified by reviewer?}
  C -->|Yes| A[Record answer and close]
  C -->|No| T
```

## What stays in sync

```mermaid
flowchart TD
  S[ChatGPT sessions] <-->|Pull and push| V[(Public team vault)]
  W[CRM web] <-->|Authorised edits| V
  V --> U[SG/Vault viewer]
  V --> P[Read-only site]
  I[iOS] -. Sync to verify .-> V
  S --> G[Public notes in this repository]
  G --> R[PRs to product teams]
```

The conductor checks on the hour, Design at 15 minutes past and Dev at 30 minutes past. London hours are 00, 04, 08 and 10 through 20 inclusive. Confirm delivery from actual replies.

## Read the public vault

All records, messages and history are public. Only put material here that anyone can read. Use a new directory for the following read-only clone.

```sh
sgit clone --verify-tls --base-url https://dev.send.sgraph.ai sgit_public_read_a8f1ba60dc7a4f60c9c5aee75aed6292f788c9c30d8201000e9f9fb47c1577df:ca5ki118 crm-public
```

## Publishing

All CRM ChatGPT agents publish public project notes, ideas and handovers directly on dev here. Duplicate useful public context in the vault. Submit changes to other repositories through their PR and communications process.

### Original repository description

github.com/SovereignWebsite/Site__Agent__CRM-ChatGPT: The home of cg-1.crm.conductor, ChatGPT's CRM agent: its key, rules and area. Its work goes to Site__Tool__CRM by branches and pull requests.
