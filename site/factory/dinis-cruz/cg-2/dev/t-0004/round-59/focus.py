"""Reconcile the two focus implementations on pinned disposable sources."""
from hashlib import sha256
from pathlib import Path
from shutil import copytree

app = Path('crm/vault-app/app.html')
tests = Path('crm/tests')
reads = tests/'browser-vault-task-reads.cjs'
refresh = tests/'browser-vault-task-refresh.cjs'

def checked(folder, path, expected):
    data = (Path(folder)/path).read_bytes()
    if sha256(data).hexdigest() != expected:
        raise ValueError(f'Unexpected revision {folder}/{path}')
    return data.decode()

study = checked('combined', app, '7bfba34b7a5e3d476c61eaf417fca62f14b5fbe159a03684fdeac1483f7909a3')
source = checked('updated', app, '00b5da64772b385f523fdf0cb775233afd148e7082ab5425ca7efa7582e82cff')
suite = checked('updated', reads, '90d6cd84e9db6a08926eba7838769b860f30471fc7cb3023f2c4ac45cc4ba7e3')
for folder in ('combined', 'updated'):
    checked(folder, refresh, 'cac96d0f64d7a8990371ab66f940f65399efc27003e64259de48fe339b0b762b')

# Keep one copy of the existing shared functions and the destination ID.
for start, stop in [('  function restoreFocus(target)', '  refresh.addEventListener'),
                    ('  // The reader may have tabbed away', '  if (!trigger) ready();'),
                    ('    const counts = VIEWS.slice', '    const known =')]:
    block = source[source.index(start):source.index(stop, source.index(start))]
    if study.count(block) != 1:
        raise ValueError('Unexpected focus overlap at ' + start)

def replace_once(text, old, new):
    if text.count(old) != 1:
        raise ValueError('Ambiguous selector ' + old)
    return text.replace(old, new)

start = source.index('      restoreFocus(refresh);')
end = source.index('\n    }\n  });', start)
study = replace_once(study, '      restoreFocus(refresh);', source[start:end])
study = replace_once(study, "restoreFocus(next.querySelector('button'))",
                     "restoreFocus(next.querySelector('.task-head button'))")
study = replace_once(study, 'nav :focus-visible,.stat:focus-visible{', 'nav :focus-visible{')
study = replace_once(study, '.record-counts:focus-visible{', '.stat:focus-visible,.record-counts:focus-visible{')

out = Path('focus')
copytree('combined/crm', out/'crm', symlinks=True)
for path, content in [(app, study), (reads, suite)]:
    (out/path).unlink()
    with (out/path).open('x') as stream:
        stream.write(content)
