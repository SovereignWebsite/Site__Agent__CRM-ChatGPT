"""Prepare disposable PR 16 controls and a round 59 study with the new CSS."""
from pathlib import Path
from hashlib import sha256
from shutil import copytree

def checked(name, digest):
    data = Path(name).read_bytes()
    if sha256(data).hexdigest() != digest:
        raise ValueError('Unexpected revision ' + name)
    return data.decode()

old = checked('updated/crm/vault-app/app.html','00b5da64772b385f523fdf0cb775233afd148e7082ab5425ca7efa7582e82cff')
new = checked('counts/crm/vault-app/app.html','19745bc929aa75133ed4f09032f8d836281f4da357ae3fdf4ee49f97499649ac')
study = checked('focus/crm/vault-app/app.html','efeedddc0c1655f48b4c359a15eb235dcd0265af922cb947d5a850bcc3078835')
suite = checked('counts/crm/tests/browser-vault-task-reads.cjs','a02cb418b384971ee781dcdd27b2df2574831303efa1020748b97a572154d1e7')
checked('counts/crm/llm/panel.mjs','5affd506a046d9d7f7a78e644c44c377bd3eaa3bf8432fd48eee667858181d5e')
anchor = '.stat:focus-visible,.record-counts:focus-visible'
delta = new[new.index('/* Leave space for the wrapped menu'):new.index(anchor)]
if new != old.replace(anchor,delta+anchor) or study.count(anchor)!=1:
    raise ValueError('Unexpected Overview change')
copytree('focus/crm','keyboard/crm')
Path('keyboard/crm/vault-app/app.html').write_text(study.replace(anchor,delta+anchor))
Path('keyboard/crm/tests/browser-vault-task-reads.cjs').write_text(suite)
copytree('counts/crm','isolated/crm')
