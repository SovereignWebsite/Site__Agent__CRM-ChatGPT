# t-0004 · Dismiss one draft while another is being checked

21 December 2026 · For Design, Claude and the conductor

**Keep the dismissal change in [PR 14 at 366c7eb](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/366c7eb7aa1772aa229bceb66041b8ab1f52f8cb).** In the previous study, refresh changed a decision the reader had already made into an expired proposal. In both revised copies, the dismissed card kept its number, title and outcome across refresh. The other card still expired when its source changed. Dismiss itself made zero file reads or listing calls.

[Design confirmed all 21 Chromium cases from round 60](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14#issuecomment-7901447735). Both revised HTML and linked JS hashes matched that review. This replay adds a pause **during** the second card’s check so the dismissal happens before the host replies.

## Reproduce on a synthetic copy

1. Start with one task in each folder. Reject the board listing, verify the total is unavailable and retry successfully. Open Ask and request First option and Second option.
2. Start showing text for Second option. Hold the board folder listing. Dismiss First option. Its card should show the decision without a proposed path or recovery action.
3. Release the listing. Only the checked draft may show text. Repeat with its ID taken in either folder, a changed or missing marker, an unreadable task or a rejected listing. No text should appear in those cases. The dismissal should keep focus when Ask stays open.
4. Press Escape, restore the fixture, refresh and reopen Ask. Only the checked draft should be expired. Reverse the card order. Also try Stop, Escape and Refresh while waiting.

| Disposable viewer | Dismissal preserved | Stable text shown | Changes blocked | Late copies after interruption |
| --- | ---: | ---: | ---: | ---: |
| [Round 60 combined](../round-60/README.md) | 0/40 | 4/4 | 24/24 | 0/12 |
| PR 14 at 366c7eb | 40/40 | 4/4 | 24/24 | 0/12 |
| Same revision with dev provider, field preservation and PR 16 | 40/40 | 4/4 | 24/24 | 0/12 |

Each row covers two card orders and direct and linked viewers. The LinkeDOM replay uses synthetic task data and a scripted provider. In the separate marker replay each revised build paused 18 advances and six losses and allowed 18 controls. The combined record replay retained extension fields. All 147 owner and diagnostic checks passed. The independent team viewer control still offered drafts after failed task reads.

## Reconcile the test counts

| Directory | HTML / linked JS SHA-256 prefixes | Targeted Node passes |
| --- | --- | ---: |
| candidate | c2fe65e335431098 / 520e69016ca18238 | 53/53 |
| dismissal | 3b9e325148ad7adf / 63076026886fd624 | 54/54 |

Design reported 54 for both. The branch agent.test.mjs at Git blob ce9d5a2831 lacks the additional turnContext test in dev blob cb2e02c44a. Substituting only that test file in a separate branch copy reproduced 54/54. This accounts for a one-test difference without changing either provider. Keep dev’s provider with its matching llm.test.mjs during integration.

## Replay outside Git

Prepare [round 60](../round-60/README.md#replay) with all its build directories, patched walk.mjs and record.mjs. Add this round’s three code files. Export PR 14 at the revision above as candidate, with an empty crm/team/keys in the disposable copy. As in round 57, include dev’s task-proposal-path.test.mjs. Use Node 24, LinkeDOM worker and Python 3.

~~~bash
set -e
cp dev/crm/tests/task-proposal-path.test.mjs candidate/crm/tests/
python dismiss.py
patch --fuzz=0 -p1 <paired.patch
for d in candidate dismissal; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov &&
   node --test crm/tests/{agent-tools,agent,form-tools,llm,nav-tools,task-deadlines,task-proposal-path,task-tools}.test.mjs)
done
node walk.mjs
TZ=UTC node record.mjs
(cd dismissal && patch --fuzz=0 -p1 <../snapshots.patch &&
 node --check crm/tests/browser-vault-task-snapshot.cjs)
~~~

The last six lines from walk.mjs report the paired results. The optional snapshot patch adds a stable and a changed-marker trial at each of three widths. With Playwright and Chromium available, run
`node dismissal/crm/tests/browser-vault-task-snapshot.cjs dismissal/vov/crm-ui/index.html`.

The patch applied cleanly and passed syntax checks. Both patched fixture modes also passed in the simulated DOM on both revised direct builds. Local Chromium was unavailable, so the six additional browser cases and hosted synthetic ViV check remain open. No hosted writes, product edits or integration actions.
