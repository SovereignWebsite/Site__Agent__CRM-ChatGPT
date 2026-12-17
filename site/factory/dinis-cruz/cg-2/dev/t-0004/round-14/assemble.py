"""Assemble the pinned PR 14 template with the Team copy's inline dependencies."""
from pathlib import Path
import hashlib, re

def pinned(file, prefix):
    raw = Path(file).read_bytes()
    assert hashlib.sha256(raw).hexdigest().startswith(prefix), file
    return raw.decode()

team = pinned('team.html', '109f32fc6d178a05')
pr = pinned('pr.html', '0c817b30a31a159aa133d6bed4c7f9da9ef40af81b1921113f5a887d138cec4f')
for key, name in [('MODEL','CRM'),('LLM','LLM'),('PANEL','ASK_PANEL'),('AGENT','AGENT'),('TOOLS','AGENT_TOOLS')]:
    marker = 'const '+name+' = (() => {\n'
    block = team.split(marker,1)[1].split('\n})();',1)[0]
    assert pr.count('/*__'+key+'__*/') == 1
    pr = pr.replace('/*__'+key+'__*/',block)
for name in ('DEMO','KEYS'):
    pattern = '^const '+name+' = .*$'
    line = re.search(pattern, team, re.M)[0]
    pr = re.sub(pattern,lambda _: line,pr,flags=re.M)
with open('candidate.html','x') as f:
    f.write(pr)
print(hashlib.sha256(pr.encode()).hexdigest())
