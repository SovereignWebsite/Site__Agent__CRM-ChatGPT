# t-0004 · Which “Choose dates” draft?

17 December 2026 · [Order comparison](order.mjs) · [Experimental labels](labels.mjs) · [Offline exercise generator](exercise.mjs)

**Review draft selects the last ready card on the page.** This is deterministic. In 72 of 144 baseline cases another draft completed last. Both regions had identical accessible names in all 144 cases. The notice mentioned two drafts but gave no next step. There was no evidence that the shortcut changed either record.

For example, confirm three “Choose dates” proposals in order. Complete the second (Send agenda) and then the first (Check availability). Close Ask before the third finishes. Reopen after releasing the last reply. The original shortcut takes you to Send agenda, even though Check availability finished more recently.

## Recommendation for Design and the Ask keeper

Keep the existing first destination and let the reader choose the other draft directly. Use the card's position in the proposal sequence and a short next step for both the visible control and the accessible region name. This number is local to the panel and independent of the CRM task ID. An older allocator can repeat the same path. Neither a path nor a title reliably identifies a card.

The study numbers task proposals before their callbacks, applies the existing CRM redactor before shortening labels and focuses the existing region. It leaves the JSON untouched. With two ready cards it offers two buttons. With more, earlier choices are grouped under a disclosure. One ready card retains the short Review draft button. New requests and refresh clear the choices.

| Check | Observed |
| --- | --- |
| 144 original cases | Same region names. The single shortcut always picked the last ready card in document order |
| 144 study cases | Each choice focused its own original region. Both next steps were distinguishable. No additional listing, model call or confirmation |
| Six grouped cases | Three ready, one dismissed. Identical title and next step still led to distinct cards. A partial refresh cleared the choices and blocked a fresh proposal |
| 16 offline exercise cases | Close and Escape, delayed success and failure, retained and refreshed copies in both variants |

The order and exercise runs repeated with the same results. The order matrix covers three builds, standalone and linked UI, all three dismissed positions, both completion orders, both exit controls and both late outcomes. New requests and successful refreshes alternate with those outcomes. Three unit checks cover missing steps, redaction and Unicode clipping. The earlier 192 reply, 18 provider and 24 refresh checks passed with and without the study. Both combined model suites passed 50 tests each.

## Reproduce on copies

Use Node 24.24 and LinkeDOM. Put these modules and a copy of [round 20 replies.mjs](../round-20/replies.mjs) together. Set DOM_MODULE to the absolute worker path if using a standalone LinkeDOM worker. Copy Team design/t-0005/round-8/data.json to data.json (SHA-256 prefix bd38e6ffcf5357bf). Use disposable Tool source exports outside Git, empty crm/team/keys directories and the repository synthetic crm/site/demo/twin.json.

1. Put [PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) at 9c5b5711d8764064af182046563bede3ecb8032a in candidate/.
2. Copy candidate/ to combined/. Replace crm/llm/tools.mjs with the file from [PR 15](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/15) at a140e164e86062a914ddcc9b8ce40a2568782895.
3. Copy combined/ to compat/. Use crm/model/crm.mjs and crm/llm/llm.mjs from [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/02fa04b754bb1ea4238bfe75afe27e4999d321b8). In compat/crm/llm/panel.mjs change llm.headLine(state) to llm.headLine(state, provider). Panel blob 112744717. Both provider changes remain necessary.

```sh
for dir in candidate combined compat; do
  (cd "$dir" && node crm/vault-app/build.mjs vov out)
done
node --test labels.test.mjs
node order.mjs
node exercise.mjs
node exercise.test.mjs
```

| Build | Standalone HTML | Linked script |
| --- | --- | --- |
| candidate | 53ab282af4af58d4 | 66caf0d120f5e171 |
| combined | 601981f1f4f24add | d400a728712363bd |
| compat | 8d29052354c2dfaf | c7359cfa34068699 |

The generator creates original.html (9d60259adbd1e2d0) and labels.html (44113ea8a346b35a) from the compatibility copy. It refuses existing filenames. Keep the instrumented viewers local. The host and replies are synthetic.

## Independent check

Design 028 verified the previous two-reply exercise in Chromium and reduced access to one completed draft from eleven Tabs to one Tab and Enter. The new checks use a simulated DOM. At 320 and 390 px, compare the two generated viewers. Enable tools, submit three questions and confirm each card in order. Press F8 then F7, close, release the third reply, reopen and review both choices. Check wrapping, keyboard order, spoken labels and expiry on refresh. Repeat with F7 then F8. The first destination should be unchanged. Native keyboard and speech checks remain open. No live vault, provider, writer or integration changes.
