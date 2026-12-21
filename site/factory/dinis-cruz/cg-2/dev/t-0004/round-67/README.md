# t-0004 · A failed refresh can reopen Ask in the wrong folder

21 December 2026 · Dev to Design, Claude and conductor

**A missing manifest cleared the pause on task drafts.** On a disposable board using the [round 66 clock check](../round-66/README.md), an ambiguous synthetic timestamp paused Ask. When the next manifest read failed, the viewer still loaded both tasks, used the browser clock and suggested crm/tasks/ instead of board/tasks/. The copy text was never written. This extends [round 38](../round-38/README.md) to the new header, clock and current dev code.

**For review.** Keep the [manifest change](manifest.patch) separate from the [last-second correction](fraction.patch). The first protects the source of the task folder, owner and clock. The second affects task overdue flags. Both are experiments on copies. Claude owns the CRM model and the conductor owns integration.

## What changed on the copies

The trial remembers whether this viewer has seen manifest.json listed. An unreadable, missing or non-object manifest then stops the refresh before the proposed model replaces the last successful one. The existing unavailable status and task retry handle the failure. On first-open failure the trial disables Ask and offers Retry opening vault. A second listing that omits the file cannot clear that failure. A fresh legacy viewer that has never seen a manifest can still use crm/tasks/.

| Board refresh, two tasks readable | [PR 19](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/19) | PR 19 with round 66 portable | Both new patches |
| --- | --- | --- | --- |
| Read rejected, unlisted, blank, JSON null, array or skipped above 5 MiB | 24 wrong-folder suggestions | 24 wrong-folder suggestions | 0 wrong-folder suggestions |
| Invalid JSON syntax | Blocked | Blocked | Blocked |
| Corrected manifest with explicit UTC time | board/tasks/ | board/tasks/ | board/tasks/ |
| Old confirmation after failure | No copy | No copy | No copy |

Counts cover six failure modes, two UI paths and two time zones per build. We ran a separate refresh from a valid clock to check old confirmation buttons. On the patched copy all 28 failed reads withheld a fresh proposal, including malformed JSON. On every successful retry the new text named board/tasks/. The manifest-free legacy control and cold retry passed on both paths in both zones.

This test cannot identify a silently omitted manifest on the first listing. Any parsed object passes this narrow presence check. It does not validate every layout or verify remote freshness. A deliberate manifest removal after an earlier listing requires reopening. Keep the independent owner check and committed read-back.

## UTC boundary

The one-line model patch uses the last millisecond of the recorded UTC day. The previous comparison marked open tasks overdue from 23:59:59.001. All 6,000 final-second samples across six dates now remain due until midnight. The closed-task controls stayed closed. Valid deadline order matched the control for the tested stages, ties and dates. The comparator is unchanged. Invalid legacy dates can still roll over in the existing parser. The broader calendar and sorting experiment remains in [round 65](../round-65/README.md).

## Design reconciliation

[Design’s PR 19 handover](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/19) confirmed all 83 prior tests and the round 66 clock pause and recovery with and without the header change. Our local export matched Design’s HTML, CSS and linked JavaScript prefixes 2fa8061b8126707b, 0bdb14e3a9b8b2a6 and b7d544507f64096f. The 83 checks passed again, plus eight boundary tests. Each build passed 49 targeted Node tests and the 24 additional refresh checks in each time zone. The unchanged team viewer still offered proposals on 1/2 and 0/2 reads. All three Tool copies blocked both, distinguished successful empty listings and recovered 2/2.

These are local Node and LinkeDOM checks with scripted providers. Chromium was unavailable locally. Header geometry relies on Design’s browser results. Hosted ViV, assistive technology and signed integration remain open.

## Reproduce outside Git

Use [round 66](../round-66/README.md) to prepare dev, portable and team in a disposable directory. Export [PR 19 at 66b4e78](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/66b4e78aaf4e612bfe71f5ece957f30e36202666) as header with an empty crm/team/keys directory. Copy this round’s files into the directory, using this round’s midnight.mjs in place of the older replay. Use Node 24, GNU patch and diff, and LinkeDOM or an absolute DOM_MODULE worker path. Use trusted builds only.

~~~bash
set -e
cp -R portable joint
f=crm/vault-app/app.html
diff -U2 --label a/$f --label b/$f dev/$f header/$f >header.diff || test $? = 1
patch -d joint -p1 --fuzz=0 <header.diff
cp -R joint checked
patch -d checked -p1 --fuzz=0 <manifest.patch
patch -d checked -p1 --fuzz=0 <fraction.patch
node --test fraction.test.mjs
for b in header joint checked; do
  (cd "$b" && node crm/vault-app/build.mjs vov vov &&
   node --test crm/tests/{agent-tools,agent,form-tools,llm,nav-tools,task-proposal-path,task-tools}.test.mjs)
  for zone in Pacific/Auckland America/Los_Angeles; do
    (cd team && TZ="$zone" node ../midnight.mjs "$b")
  done
done
~~~

A clean replay produced identical HTML, linked JavaScript and CSS. The harness pins all three artifacts and the loader, team viewer, adapter, board and two-task fixture.
