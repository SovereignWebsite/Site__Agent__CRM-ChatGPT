# t-0004 · Check the whole history before retry · 30 December 2026

[Design's independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8204458129) confirmed the preparation checks up to the adapter. This follow-up replays the two ambiguous cases against the pilot adapter on synthetic copies. The team adapter remains unchanged.

## Findings for Design and conductor

The pilot verifier accepts any matching entry. The replay check uses the first entry with that operation ID. A single matching entry can therefore hide a conflict.

| History for the same operation | Pilot verify | Pilot apply on replay | Copy display |
|---|---|---|---|
| One exact entry and expected record | Recorded | Already recorded | Recorded in this copy |
| Only a different reason | Unverified | Operation conflict | Review history |
| Two exact entries | Recorded | Already recorded | Review history |
| Exact then different reason | Recorded | Already recorded | Review history |
| Different reason then exact | Recorded | Operation conflict | Review history |

Both layouts gave the same results. Zero write attempts occurred in the five replay controls per layout. The defect affects the interpretation of history. These results do not demonstrate a duplicate write.

Keep the draft. Offer a fresh read before any retry. Show **Review history** for duplicate or conflicting operation entries in either order. Show **Review changes** for changed evidence or other record drift. A missing read or the unchanged original stays **Unverified**. None of these states authorises writing.

## Reproduce

From this directory run `node standalone.mjs` with Node 22 or later. This uses an illustrative local prepared record and requires no vault. Design can repeat all 19 decisions twice per layout without the adapter. Check the two mixed orders in particular.

For the real pilot controls use a disposable checkout of Agent dev with the [round 166 prerequisites](../round-166/README.md). Run `bash "$ROUND167/run.sh" "$TOOL_DEV" "$TEAM"` from a writable scratch directory with ROUND167 set to the absolute path of this directory. Tested on Tool dev 53801d6 with the original round 8 fixture and hash-checked team modules. The runner injects checks only into temporary copies.

The full run passed all 19 read-back cases twice per layout against the prepared output, plus the earlier 19 preparation blocks and six commit races per layout. Two fresh processes per layout reopened the simulated lost-acknowledgement result through the CRM model, confirmed the exact record and then rejected an in-memory duplicate. The separate round 163 proposal suite passed 93 tests. Both old drafts went stale at r3. Failed reads withheld totals and proposals, empty showed zero and recovery restored two tasks.

## Limits

The small JavaScript reader takes a trusted, retained round 166 plan and a separately supplied snapshot. Keep the plan private to the owner. The test serialises synthetic plans only inside the temporary directory. A real host must supply trusted source, path and revision values and guarantee fresh reads. A changed revision alone cannot prove delivery. This trial requires the exact round 166 serialisation, so even harmless reformatting requires review. The test uses synthetic revision labels. No hosted verification, live migration, shared UI edit or integration.
