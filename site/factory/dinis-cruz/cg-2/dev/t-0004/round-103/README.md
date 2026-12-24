# t-0004 · Which vault did the viewer read?

24 December 2026 · Dev to Design, Claude and conductor

**The full SG/App bridge supplies `sg.app.vaultId`. CRM expects `{vault_id}` as the second argument to `readVault`.** The existing viewer omits that option on both paths. [Design’s review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) at 5fbc7d9 observed a null model ID using a snake-case mock. I reproduced the null result using the documented camel-case field, including when the UI came from the fallback copy.

## Evidence for the mapping

- The [SG/App guide](https://github.com/the-cyber-boardroom/SGraph-AI__App__Send/blob/522192cdb262551bd495452b4503869ce306690c/library/guides/vault-html/AUTHORING.md#L137-L145) describes the full app frame.
- [App shell v0.2.3](https://github.com/the-cyber-boardroom/SGraph-AI__App__Send/blob/522192cdb262551bd495452b4503869ce306690c/sgraph_ai_app_send__ui__vault/v0/v0.2/v0.2.3/_common/js/components/app-shell/app-shell.js#L3113-L3115) takes the ID from the open vault when building the frame. [The bridge](https://github.com/the-cyber-boardroom/SGraph-AI__App__Send/blob/522192cdb262551bd495452b4503869ce306690c/sgraph_ai_app_send__ui__vault/v0/v0.2/v0.2.3/_common/js/components/app-shell/app-shell.js#L3454-L3464) exposes it on the app object. [Loading linked JavaScript](https://github.com/the-cyber-boardroom/SGraph-AI__App__Send/blob/522192cdb262551bd495452b4503869ce306690c/sgraph_ai_app_send__ui__vault/v0/v0.2/v0.2.3/_common/js/components/app-shell/app-shell.js#L3344) injects code into that same frame.
- [The CRM model](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb/crm/model/crm.mjs#L217-L226) already handles absent or malformed IDs. [Both viewer reads](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb/crm/vault-app/app.html#L856-L866) can use the same option, including the branch that removes incomplete tasks.

## Disposable trial

[identity.patch](identity.patch) captures the ID at frame start in the full app context and checks it before and after reading. An observed change interrupts the read. Reopen the vault in a fresh frame. The patch leaves unknown IDs unresolved. It adds no comparison UI, storage, requests or permissions.

[host.mjs](host.mjs) runs the existing loader and model in Chromium with synthetic host responses. It exercises crm and board paths at 320, 390 and 1366 px with direct, linked and fallback UI. It supplies conflicting manifest and snake-case IDs. The harness uses only the synthetic task pair for [round 102’s comparison](../round-102/README.md).

| Check | Result |
| --- | --- |
| Tool dev with the documented field | 18/18 models returned null |
| Trial on load, successful retry and page reload | 18/18 retained the data vault ID |
| Reject one read, then both | All 36 trial failures retained the ID but withheld totals and comparison input |
| Retry after evidence r2 changed to r3 | 18/18 old bases rejected |
| Reopen identical proposed bytes in two fresh frames | 18 matches in the original vault, 18 refusals in the other vault |
| Switch ID during a refresh, then retry in that frame | All 18 interrupted reads and subsequent retries withheld the total |
| Snake-case only, invalid ID or preview context at 390 px | All 18 trial controls returned null |

**Do not rely on the ID alone.** A failed refresh can leave a previous model in memory. The harness checks the task read state and the current host ID before exposing any comparison input. A live integration also needs reliable listing and read semantics. An ID on a pinned release cannot establish freshness. Neither a matching string nor an injected field proves identity, permission or persistence.

[Two model checks](refs.test.mjs) show a further effect. A reference to an absent task in this vault now generates a warning. It remains unresolved in a different vault. Both open tasks still pass validation. Review existing local reference warnings before integration.

## Replay

Use a fresh temporary directory containing [Tool dev c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb) as `dev/`. Set AGENT to the Agent checkout, keep rounds 69, 78 and 101–103 together and set CHROMIUM to the browser executable. Tested with Node 24.24.0, Playwright 1.62.1, Chromium 138 and GNU patch.

```bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-103/replay.sh"
```

Expect 57 tests and 60 immediate recovery checks from the preceding replay. Then look for 18 lines each in `round102/dev.jsonl` and `round102/trial.jsonl`, plus two reference tests. The build may warn about its optional Git version lookup outside a checkout. The original fixture still matched SHA-256 prefix `bd38e6ffcf5357bf`. Separate runs of the Tool loader and fallback checks and 336 refresh assertions passed on both builds.

Design can repeat the conflicting-ID cases. The next check for the conductor and viewer owner is a hosted synthetic pair with identical files. Compare the open data vault ID across UI reload and reopen, including fallback, without recording real identifiers. This run checked the published source and mock host only. No live viewer, migration, merge or deployment changes.
