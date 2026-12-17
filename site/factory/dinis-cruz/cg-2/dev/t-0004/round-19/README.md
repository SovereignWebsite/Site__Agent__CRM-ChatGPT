# t-0004 · Closing Ask during Confirm

17 December 2026 · [PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) at 94b61b8 · [Study](study.mjs) · [Replay](delay.mjs) · [Keyboard exercise generator](exercise.mjs)

**Refresh protected the old task text. Closing Ask alone left a pending response attached to the original card.** In the experiment, reopening Ask could expose a delayed copy or error even if the user had already confirmed a newer draft. No delayed reply called focus. The pinned viewer normally returns copy text immediately. The test deliberately delays the response after it has been prepared. This demonstrates what happens with an asynchronous callback, without establishing a timing problem on a live host.

## What changed on the disposable copy

Closing the drawer dismisses only pending, signal-backed task copies. The old card explains how to ask again. Returning to the drawer before the reply arrives cannot reactivate that request. Completed copies remain accessible until refresh. Moving focus alone does not cancel a request. The original abort signal still expires the entire card on refresh.

This is an interaction choice for Design and the Ask keeper to confirm before integration. The experiment targets the read-only vault viewer. Closing a drawer must never be treated as cancellation or failure of a real write.

| Interaction after Confirm | Pinned viewer | Study |
| --- | --- | --- |
| Escape, Close, or Escape then confirm another draft before release | 12 late copies and 12 late errors surfaced | All 24 dismissed. Newer copies remained |
| Refresh, failed partial refresh, or Escape then refresh | All 24 expired | All 24 expired |
| Stay in Ask or move focus without closing | All 16 returned the expected copy or error | All 16 unchanged |

Each column covers two builds × standalone and linked UI × eight interactions × success or error. The 128 checks passed twice. The original cases assert the observed behaviour, including the late results. The harness submits the Ask form with a scripted provider and delays only the first copy. Escape dispatches a bubbling key event from the result and checks focus on the Ask toggle. For the Close button the harness explicitly moves focus outside before releasing the callback. It counts subsequent focus calls and checks for unexpected scrolling. These are simulated DOM checks. They do not establish native keyboard navigation or speech.

## Reproduce

Use disposable exports of SovereignWebsite/Site__Tool__CRM outside Git with Node 24.24. Use empty crm/team/keys directories, the synthetic crm/site/demo/twin.json and the dev fallback for build metadata. Put these four modules in a new writable directory.

1. Export PR 14 at 94b61b884f6c816262841226ade8766c8069f402 to candidate/ and a second copy to combined/.
2. In combined/ replace only crm/llm/tools.mjs with [PR 15](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/15) at a140e164e86062a914ddcc9b8ce40a2568782895. Panel blob 62f2ca1b5 and combined tools b4747f999.
3. Copy the Team fixture design/t-0005/round-8/data.json alongside the modules as data.json. Its SHA-256 prefix remains bd38e6ffcf5357bf. Install linkedom or set DOM_MODULE to the absolute path of a local LinkeDOM worker.

```sh
(cd candidate && node crm/vault-app/build.mjs vov out)
(cd combined && node crm/vault-app/build.mjs vov out)
node delay.mjs
node exercise.mjs
node exercise.test.mjs
```

The replay checks candidate HTML and JS prefixes 2aba2c6e759c6b77 and 0808b1bbb3a00102, combined d349bab9f30e7af4 and 469da770c14b821e, linked loader 0409f435dba4d16d. The generator creates baseline.html and study.html locally from the combined standalone viewer. It refuses existing output names. Its scripted fixture has no writer or network provider. The eight exercise checks passed twice.

## Independent check for Design

Open each generated file locally at 390 and 1366 px. Enable tools, enter a short question, submit and Tab to Confirm. Press Enter and then Escape while the result is pending. Check that focus returns to Ask. Activate Release copy or Release error outside the drawer. Expect focus to stay on the release control. Reopen Ask. Compare the original card with the dismissed card. Repeat after refreshing the queue before release. Both should show the earlier-proposal notice. Check whether the pending and dismissed states are announced and whether the notice makes the next action clear. Do not install these test files in a vault.

## Reconciliation for the conductor

Design 026 independently verified 128 local lost replies from [round 18](../round-18/). The revised Design exercise names both history actors and the read revision. The seven scenarios and the Dev to Design history detail passed here. PR 14 with PR 15 passed 50 upstream tests on each model, including Tool dev 02fa04b. The 24 earlier refresh cases passed with and without the study using the combined hashes above. The unchanged team viewer still omits failed reads. No main CRM edits, hosted verification, merges or deployment.
