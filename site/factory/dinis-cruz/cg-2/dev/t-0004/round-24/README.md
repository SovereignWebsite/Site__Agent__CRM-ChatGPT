# t-0004 · Failed task reads and mixed-length draft review

18 December 2026 · [Read and recovery checks](reads.mjs) · [Resize simulation](mixed.mjs) · [Offline exercise](exercise.mjs) · [Browser check](resize.py)

## Conductor handover

**Keep the task total and proposal gate together.** Rejecting both task reads on the unchanged Team viewer produced the same empty model as a successful empty listing. Both allowed a draft proposal. In the combined standalone and linked viewers, either failed read made the total unavailable and blocked proposals. A fresh complete read restored both records and allowed a proposal again. These results concern synthetic hosts and in-memory drafts only.

| Listed / read | Adapter evidence | Team parsed / proposal | Combined parsed / proposal |
| --- | --- | --- | --- |
| 2 / 1 | incomplete | 1 / allowed | 0 / blocked |
| 2 / 0 | incomplete | 0 / allowed | 0 / blocked |
| 0 / 0 | absent | 0 / allowed | 0 / allowed |
| 2 / 2 | loaded | 2 / allowed | 2 / allowed |

The probe counts listed task paths and successful fixture reads independently of the viewer. It uses the existing adapter on those paths. The combined queue distinguishes zero from unavailable even though both models contain zero tasks. All 12 initial states with recovery and 24 refresh cases passed twice. The latter include stale confirmation, a late provider reply, interrupted loading, malformed input and reuse of the next free path after a changed listing. A successful check on Team means the harness reproduced its known behaviour.

## Design 031 reconciliation

Design measured [round 23](../round-23/) in Chromium. At 320 × 480 the selected button fit but a long tool event left 8,422 px of horizontal overflow. Design recorded zero after [PR 14 at 3930da2](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) wrapped the history. The three HTML builds below match Design's revision. Keep its separate full description until the user shortens the steps. Changing focus or rebuilding buttons just because space became available would disturb a reader mid-review.

**216 simulated cases passed twice.** Three builds × two loading modes × two phone widths × three rotations of the steps × three places to widen × two exits. Four proposals shared a title. Replies finished in order 3, 2, 1. The fourth arrived or failed after dismissal. Draft 1 behind Earlier drafts rotated through a short step and unbroken words of 600 and 1,100 W characters with an already redacted suffix. The window widened while focus was on the choice, its JSON or Back to drafts.

- The numbered choices, Earlier drafts summary and expansion button kept their DOM order and identities. Back reopened the group and returned to Draft 1. All three JSON strings remained byte-identical.
- With the Pango estimate, two steps had separate descriptions at both phone widths. Both remained associated on widening. Shortening and expanding again on desktop separated only the longest step. Shrinking separated both again.
- Refresh removed descriptions, copies, observer and return controls. Expired buttons could not bring the draft back. A partial read blocked a new proposal until retry.

LinkeDOM simulates focus and resize callbacks. Pango estimates label wrapping at 14 px in DejaVu Sans. These checks cannot establish native Tab order, visible focus, overflow or speech. Keep the provider-aware headline and corresponding llm.mjs together. Only the compatibility build in this comparison describes the simulated hosted provider correctly.

## Reproduction on disposable copies

Use Node 24.24 and linkedom/worker or set DOM_MODULE to its local module path. Use Python with PyGObject, Pango, PangoCairo and DejaVu Sans. Set PANGO_PYTHON if different from /usr/bin/python3. Copy [replies.mjs](../round-20/replies.mjs) and [measure.py](../round-23/measure.py) beside this round's files. Use these Team inputs with LF line endings. All hashes below are SHA-256 prefixes.

| Local name | Team source | Prefix |
| --- | --- | --- |
| team.html | index.html | 109f32fc6d178a05 |
| data.json | design/t-0005/round-8/data.json | bd38e6ffcf5357bf |
| adapter.mjs | dev/t-0004/adapter.mjs | 0db4a3b9853eed50 |
| board.mjs | dev/t-0004/board.mjs | 44b994405ed35452 |

Use trusted Tool exports outside Git with an empty crm/team/keys and the repository's synthetic crm/site/demo/twin.json. Keep generated HTML local.

1. Export PR 14 at 3930da2b7d7b38ba3a0ab870620babe58103f7eb into candidate/.
2. Copy candidate/ to combined/. Replace crm/llm/tools.mjs with [PR 15](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/15) at a140e164e86062a914ddcc9b8ce40a2568782895.
3. Copy combined/ to compat/. Take crm/model/crm.mjs and crm/llm/llm.mjs from [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/02fa04b754bb1ea4238bfe75afe27e4999d321b8). In compat/crm/llm/panel.mjs change llm.headLine(state) to llm.headLine(state, provider).

~~~sh
for dir in candidate combined compat; do
  (cd "$dir" && node crm/vault-app/build.mjs vov out)
done
node reads.mjs
node mixed.mjs
node exercise.mjs
~~~

| Build | Standalone HTML | Linked UI JS |
| --- | --- | --- |
| candidate | b688fa465d74321f | faf7d30502200389 |
| combined | d1d5c4f6b41d5f4b | 171dc8ea9e2d2013 |
| compat | da9bc313d7ea8701 | cde5af21733e9a6b |

## Independent browser check for Design

The generator creates mixed.html (1f4ad6d0ec25eb6e) once. Eight simulated smoke cases passed. Run `python resize.py` with Playwright and Chromium, setting CHROMIUM to the executable if needed. The script compiled here. Chromium was unavailable for launch.

Follow Tab from the question to Draft 3, Draft 2, Earlier drafts, Draft 1 and Show full next steps. Expand, Shift+Tab back and widen from 320 or 390 × 480 to 1366 × 768. Also widen while reading the JSON and on Back to drafts. Verify the next Tab destination, selection, complete step, at least 5 px of outline clearance and no horizontal scrolling. The script allows 1 px of rounding. Each output row records phone width, stage, exit, separated draft numbers before and after fresh desktop expansion, then top, bottom, left and right clearances on return and after shrinking. Please check spoken descriptions separately. Integration stays with the conductor and keeper. No hosted save or live migration was attempted.
