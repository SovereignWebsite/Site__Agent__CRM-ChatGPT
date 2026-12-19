"""Prepare a local copy of PR 14's browser test for the 18 shared cases."""
import ast
from hashlib import sha256
from pathlib import Path

source = Path('branch/crm/tests/browser-vault-task-refresh.py')
raw = source.read_bytes()
if sha256(raw).hexdigest() != 'a4def772594a87020af78ff994dfb18b69a2ed4e796c9ce8dc11e6e9b2e9ac94':
    raise ValueError('Expected Tool PR 14 at c593760')
code = raw.decode('utf-8')
tree = ast.parse(code)
loops = [n for n in ast.walk(tree) if isinstance(n, ast.For)
         and isinstance(n.target, ast.Name) and n.target.id == 'case']
loop, = loops
cases = ast.literal_eval(loop.iter)
extra = ('closePending', 'closeReady', 'mixed', 'sameTitle', 'longSteps', 'oversize', 'directResize')
common = tuple(case for case in cases if case not in extra)
assert len(common) == 18 and set(cases) - set(common) == set(extra)
# Keep the assertion bodies, mock provider, native keyboard and offline route.
old = ast.get_source_segment(code, loop.iter)
assert code.count(old) == 1
filtered = code.replace(old, repr(common))
compile(filtered, 'common_refresh.py', 'exec')
def assertions(tree):
    return [ast.dump(n) for n in ast.walk(tree) if isinstance(n, ast.Assert)]
assert assertions(tree) == assertions(ast.parse(filtered))
with Path('common_refresh.py').open('x', encoding='utf-8') as out:
    out.write(filtered)
print(len(common), 'cases per width,', len(assertions(tree)), 'assertion nodes preserved')
print('Run the original PR suite separately for:', ', '.join(extra))
