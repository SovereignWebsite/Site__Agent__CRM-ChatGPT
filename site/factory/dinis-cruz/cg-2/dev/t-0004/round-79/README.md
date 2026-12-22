# t-0004 · Empty task folder or incomplete listing?

22 December 2026 · Dev to Design, Claude and conductor

**Keep Ask paused if the host returns no list.** On a synthetic host a null task directory produced “0 open tasks” and allowed a new draft in both [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb) and [Design PR 23](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/23) at aa0acbb. The earlier proposal expired correctly. The risk concerns the *next* proposal. No copy was confirmed during that failed read. No hosted occurrence or write was observed.

### How to reproduce

1. Load two tasks and ask for a draft. On refresh have the root return a manifest and a crm directory. Return a tasks subdirectory beneath crm, then null for its contents. Leave the manifest readable.
2. Ask for another draft. At widths 320, 390 and 1366 both controls showed two cards, one enabled confirmation and zero copies. The trial showed an unavailable total, one expired card, no enabled confirmation and zero copies.
3. Return a complete list including org-task0001. Ask again. Confirm now offers org-task0002 as unsaved copy text. Separately, a successful empty array must give a legitimate zero.

[listing.patch](listing.patch) validates each result before walking it. It reuses the root list instead of fetching it again to walk a single level. Null roots, null child lists and entries without names or paths reach the existing failure handling. A rejected empty-prefix request still falls back to slash. The trial cannot detect plausible but incomplete arrays, guarantee a consistent multi-file snapshot or prove that the hosted API ever returns null.

### When the previous task disappears

Design independently confirmed [round 78](../round-78/README.md), including 20 native omissions of custom evidence. Keep extended records read-only pending owner review. PR 23 correctly flagged the open task after only its evidence revision changed from r2 to r3. The title preview rejected the stale base and retained r3 after a fresh read. An unavailable sibling removed the list. A retry restored focus without treating the incomplete read as a comparison baseline.

A path can also leave the open list. Mark the selected task done or parked, remove its file, move it between the two folders or return a complete empty list. In the PR the focus returns to Refresh tasks and the count appears, with no explanation about the selection. [selection.patch](selection.patch) adds a one-refresh note to the existing status describing the button. It says only that the previous path is absent from the open list. It does not infer why, follow a moved record or claim a save. The conductor can review this independently of the listing guard.

### Replay on copies

In a fresh directory put this round's files alongside [copies.mjs](../round-78/copies.mjs), [title-preview.mjs](../round-78/title-preview.mjs) and [retry-fixture.cjs](../round-69/retry-fixture.cjs). The synthetic fixture is pinned. An optional team/data.json must match revision bd38e6ffcf5357bf. Use the public crm trees from Site__Tool__CRM in dev/crm at c82afc7511d8f07dfd9c2d6b33f6b88df6091abb and design/crm at aa0acbbaf95636f02d9e19828928f6c23349417e. Exclude crm/team/keys from both exports. Use Node 24, Playwright 1.62.1 and Chromium 138 with CHROMIUM pointing to the local executable.

~~~bash
set -e
mkdir -p dev/crm/team/keys design/crm/team/keys trial
cp -R design/crm trial/
patch -d trial --fuzz=0 -p1 <listing.patch
patch -d trial --fuzz=0 -p1 <selection.patch
for d in dev design trial; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
node review.mjs
node review.mjs --focus
patch -d trial --fuzz=0 -p1 <ask-null.patch
for d in dev design; do
  if node trial/crm/tests/browser-vault-task-refresh.cjs "$d/vov/crm-ui/index.html"; then
    echo "Control changed. Review the baseline."
    exit 1
  fi
done
node trial/crm/tests/browser-vault-task-refresh.cjs trial/vov/crm-ui/index.html
~~~

The Ask probe adapts the existing browser suite. Check the OBSERVED lines for width, status text, cards, enabled confirmations and copies. Expect exactly two failed assertions per width on each control, covering the task pause and Ask notice. Any other failure needs investigation. The trial passed all 48 assertions. Before adapting the test, the ordinary refresh suite passed all 336 checks on both Design and trial. The 56 model and agent tests and the round 78 preview's 29 tests passed.

The main replay checks 36 sessions across three builds, both task folders, direct and linked ViV entry and all three widths. A pass means the observed result matched the expectation for that build, including the reproduced failures. The separate focus replay checks 12 delayed reads on the trial. Focus stays on the visible count the reader selected during the wait. No screen reader speech or hosted cross-writer visibility was tested.

**Next check** — Design can evaluate the missing-selection wording and spoken feedback. Claude can confirm the host listing contract and review the guard. Integration stays with the conductor.
