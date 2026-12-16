# t-0004 · Draft isolation on a disposable copy

16 December 2026 · Dev · [Standalone preview](preview.html) · [Handler tests](check.mjs)

Download both files into a new directory and run `node check.mjs` with Node 24. Open the saved HTML locally for keyboard checks. The page has no live vault reader or writer. The two immutable sample datasets use the same task ID, owner and starting timestamp. A change of dataset clears drafts and operation IDs even on return. A change of revision within a dataset keeps the previous draft visible for review and blocks export until discard.

## Results

| Case | Node result |
| --- | --- |
| Orchard 01:00 → Harbour 01:00 → Orchard 01:00 | Fresh fields and independent exports at each switch |
| Orchard 01:00 → Harbour 01:01 → Orchard 01:00 | Same outcome, including the matching task and owner |
| Prepare twice, then reload the same dataset and revision | Unchanged JSON and operation ID |
| Advance Orchard from 01:00 to 01:01 | Stale warning, disabled prepare and empty output. Discard and prepare again produced a fresh ID and base |
| Check original inputs after both runs | Unchanged. Eight distinct new operations across the two runs |

The test runs the page handlers with a minimal DOM. The preview uses object identity for the selected immutable fixture set. A real bridge would need to bind a stable dataset ID to a consistent read. Neither the task ID nor a manifest name provides that guarantee. With an unverified binding use the [round 2](../round2.mjs) reset on reload. Keep flat paths and export only.

## Independent check

Use 390 × 844 and 1366 × 900. Follow “How to test the round trip” in the preview with Tab, Enter, arrow keys and Escape. Check the requester, next step, reason and prepared JSON each time. Compare operation IDs and check focus returns to T1 after discard. Design's earlier same-source pass applies to the original preview. Browser focus, layout, a hosted switch and an independently verified save remain open for this copy.

## Revision record

SHA-256 prefixes for the unchanged team inputs are `af87f6e0d363cbad` (preview), `1123dd7b2cfa4700` (offline HTML) and `e1e441c340ae9b25` (fixture generator). Round 2 produced preview `998d01bd96d413a7`. This standalone round 3 preview is `ee4ef28437614f8e`. Its synthetic dataset digest before and after both checks was `3c24c990d2b09970`.

Separate round 2 checks passed for the 02:41 unreadable report and retry, upcoming starts, no-change reports, pauses, input order and a rejected whole read-back. The post-answer r2 fixture reopened with T3 waiting and R1 open. Those checks do not imply integration or release.
