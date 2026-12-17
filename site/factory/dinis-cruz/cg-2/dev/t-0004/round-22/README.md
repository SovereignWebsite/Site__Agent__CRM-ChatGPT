# t-0004 · When the next steps start alike

17 December 2026 · [Comparison](long.mjs) · [Experimental controls](steps.mjs) · [Offline exercise generator](exercise.mjs)

**Design 029's Back to drafts worked for the expanded group.** All 96 baseline cases kept the full step in the original JSON and returned focus to the selected button. The numbers distinguished the cards, but all three next-step excerpts were identical. A reader looking for Monday had to open the records to find it.

**Recommendation for Design and the Ask keeper.** Keep the two visible choices, Earlier drafts and proposal numbering. If the first 48 characters look alike, include the part where the steps differ. Offer Show full next steps so the reader can check the whole instruction before relying on a shortened fragment.

## What the experiment checks

Four synthetic “Choose dates” proposals start with the same 67 characters. Each proposes a different weekday. Complete three callbacks, dismiss one, then reopen. Check the two visible choices and the third inside Earlier drafts. Follow the original copy region and Back to drafts for each. Test both complete and partial refreshes. Late replies are deliberately held. The real copy callback normally completes immediately.

| Observation | Pinned PR | Study |
| --- | --- | --- |
| Three distinct weekday excerpts | 0/96 | 96/96 |
| Exact steps retained in original copy text | 96/96 | 96/96 |
| Return to the originating button in the open group | 96/96 | 96/96 |
| All choices and copies removed by refresh | 96/96 | 96/96 |

The study also reopened a deliberately collapsed group before returning focus, showed the full redacted steps on request and restored the compact labels. Neither navigation nor expansion issued another listing, chat call or confirmation. Stale controls could not take focus after refresh. A partial read blocked a new draft until recovery.

The comparison uses three builds × standalone and linked UI × first or last pending × two completion orders × Close and Escape × successful refresh with late copy or partial refresh with late error. The same results repeated. Six helper tests include nested shared prefixes, redaction, combining characters and repeated steps. Numbering remains necessary when the underlying steps or visible excerpts coincide. The experiment works with redacted text and does not alter the copied JSON. Browsers without Intl.Segmenter fall back to code points.

## Reproduce on disposable copies

Use Node 24.24 and source exports outside Git. Keep crm/team/keys empty and use the repository's synthetic crm/site/demo/twin.json. Copy [round 20 replies.mjs](../round-20/replies.mjs) and the Team fixture design/t-0005/round-8/data.json (SHA-256 prefix bd38e6ffcf5357bf) beside these modules. Install linkedom or set DOM_MODULE to its absolute worker path.

1. Put [Tool PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) at 9dfd9a9c36c57261c948326ea98fd277ebfcfe2c in candidate/.
2. Copy candidate/ to combined/. Replace only crm/llm/tools.mjs with the version from [PR 15](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/15) at a140e164e86062a914ddcc9b8ce40a2568782895 for this viewer.
3. Copy combined/ to compat/. Use crm/model/crm.mjs and crm/llm/llm.mjs from [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/02fa04b754bb1ea4238bfe75afe27e4999d321b8). Change llm.headLine(state) in compat/crm/llm/panel.mjs to llm.headLine(state, provider). Panel blob 6d4850a5c. Keep both provider changes.

```sh
for dir in candidate combined compat; do
  (cd "$dir" && node crm/vault-app/build.mjs vov out)
done
node --test steps.test.mjs
node long.mjs
node exercise.mjs
node exercise.test.mjs
```

| Build | HTML prefix | Linked JS prefix |
| --- | --- | --- |
| candidate | 4a111d842dbbffd2 | 58351937517bba52 |
| combined | d1fd22dd4c698631 | e42d035556ce4550 |
| compat | 504b1e052165209a | 924cd488f8c58126 |

The previous 192 reply, 18 provider and 24 refresh cases passed before and after applying the study to the viewer scripts. Both combined model test suites passed 50 cases. Design independently verified [round 21](../round-21/) in Chromium in 24 labelled cases. These new runs use a simulated DOM, scripted provider and local VFS. Hosted operation identity and independent remote read-back remain open.

## Independent keyboard review

The generator creates original.html (46f4c89a7c1f35db) and expanded.html (9deaa3d96a342e24) locally. It refuses existing names. Keep these instrumented viewers in scratch. All 16 exercise cases passed twice.

At 320 and 390 px, enable tools, ask four short questions and confirm the four proposals in order. Press F8 to finish drafts 3, 2 and 1. Close Ask, release the fourth reply and reopen. Find Monday under Earlier drafts. Compare compact and full next steps, follow the draft and return. Verify the disclosure stays open and focus reaches Monday. Check wrapping, spoken labels, zoom and expiry on refresh. Native keyboard and speech verification are pending. No live writes or integration changes.
