"""Use a fresh directory outside Git. Keep both provider/test pairs intact."""
from pathlib import Path
from hashlib import sha256
from shutil import copytree

def checked(root, name, digest):
    data = (Path(root)/'crm'/name).read_bytes()
    if sha256(data).hexdigest() != digest:
        raise ValueError('Unexpected revision ' + root + '/crm/' + name)
    return data

page = 'vault-app/app.html'
panel = 'llm/panel.mjs'
suite = 'tests/browser-vault-task-snapshot.cjs'
before = checked('branch', page, 'a8eb9c98942dbd5fd2dee0e2f1143f37a94322672c272d45c922f0f680581062')
after = checked('candidate', page, '68678f1e615a2571240691fe7cb8cd585d99c9fe6786f6c8b47ac70d4b33ebb7')
current = checked('keyboard', page, '73d910ba0adb36d43bcb9c196a1c9f68a7a185f158e4899c6860467f261c9f95')
checked('keyboard', panel, 'fea7cce1e0bf248df4aa59f12952a7e49d554833be2c55834ab0460dda31fbd0')
checked('keyboard', 'tests/llm.test.mjs', 'ae578784a1811f9c1f668144a7dbf0f0e1a914d2359a2103f42b6469b015017b')
checked('candidate', 'tests/llm.test.mjs', '587c80d991b5ac26535f5377cff00b12e87572a35aae45c70632be3862450f5b')
new_panel = checked('candidate', panel, 'ccd863646e92746da1570cd900da7deda5634294aca76a005d6ab7cf19130b2a')
new_suite = checked('candidate', suite, '453173f1196c0818899a54fb6468deed2ccf5fc35d62591b781c39b396f94391')
anchor = b'.ask-brief{'
delta = after[after.index(b'.ask-proposal.is-dismissed'):after.index(anchor)]
if after != before.replace(anchor,delta+anchor) or current.count(anchor)!=1:
    raise ValueError('Unexpected style change')
out = Path('dismissal')
out.mkdir()
copytree('keyboard/crm', out/'crm')
for name,data in [(page,current.replace(anchor,delta+anchor)),(panel,new_panel),(suite,new_suite)]:
    (out/'crm'/name).write_bytes(data)
