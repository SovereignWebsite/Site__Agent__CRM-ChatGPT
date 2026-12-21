"""Apply the two PR 14 updates to a disposable round 61 comparison."""
from hashlib import sha256
from pathlib import Path
from shutil import copytree

def checked(root, name, digest):
    data = (Path(root)/'crm'/name).read_bytes()
    if sha256(data).hexdigest() != digest:
        raise ValueError('Unexpected revision ' + root + '/crm/' + name)
    return data

files = {
    'llm/panel.mjs': ('ccd863646e92746da1570cd900da7deda5634294aca76a005d6ab7cf19130b2a',
                      '28f1069761ac18331fe0392bdfc8080f89da0ae0125be8500f73e961402f6143'),
    'tests/browser-vault-task-snapshot.cjs': ('453173f1196c0818899a54fb6468deed2ccf5fc35d62591b781c39b396f94391',
                                              '8391a9899d857b7cf226a92a969215af18e03967dd8ddbdc18de1bb27eede9b8')
}
checked('latest14', 'vault-app/app.html', '68678f1e615a2571240691fe7cb8cd585d99c9fe6786f6c8b47ac70d4b33ebb7')
checked('dismissal', 'vault-app/app.html', 'f3a033be1241c70d2d1ea4fc22b1dffb1626f465eb63a95df30803d5acee4aa3')
changes = {}
for name,(old,new) in files.items():
    checked('dismissal',name,old)
    changes[name] = checked('latest14',name,new)
out = Path('anchored')
out.mkdir()
copytree('dismissal/crm',out/'crm')
for name,data in changes.items():
    (out/'crm'/name).write_bytes(data)
