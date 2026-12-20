"""Reproduce the layout on a disposable round 57 study, without touching its sources."""
from pathlib import Path
from hashlib import sha256
from difflib import SequenceMatcher

pins = {'dev/crm/vault-app/app.html': 'c52042b0cb749000de14c7541cda7bf1239f950b42cfa656acb410330b5ad979',
 'layout/crm/tests/browser-vault-task-reads.cjs': '5d9fd0985f78482077a498eb1c73a683d981c3b291bf73eb197003d8d5ca0ef0',
 'layout/crm/tests/browser-vault-task-refresh.cjs': 'cac96d0f64d7a8990371ab66f940f65399efc27003e64259de48fe339b0b762b',
 'layout/crm/vault-app/app.html': 'fbf15da81706fbc380ae2c61349f4a6358e194bf4d3e2736cc5eaf65533cb470',
 'study/crm/llm/agent.mjs': 'fe618dff313d2f90b2b823430be2c22061a847af028fad6a4cfab2fdc82eab7f',
 'study/crm/llm/llm.mjs': 'fc97d1bd58eaf783d43125ed2e0a7e8ab5ce89134f2318625af3fbc7ea23a6b9',
 'study/crm/llm/panel.mjs': 'fea7cce1e0bf248df4aa59f12952a7e49d554833be2c55834ab0460dda31fbd0',
 'study/crm/llm/tools.mjs': '0252ab65608678f0bb155aafa6fbe15f4df941cae2c3be2b6b79ff27dfa00560',
 'study/crm/model/crm.mjs': '028c6113c4301a4be039bf1a3418d547ee7eddf1cca8d8980147a1f942e85676',
 'study/crm/site/demo/twin.json': '9888011d316831cf257ea593ae97cdfd14d9647b2cd1014207e9957b747182f4',
 'study/crm/tests/agent-tools.test.mjs': '7c2d768c9c901b884cdd18bab7e25cc30e2eca6d586be4816627c21addeb6e11',
 'study/crm/tests/agent.test.mjs': '75fd6667ff5759364f7d3fd9cd6f93f2eb6eaa84a9221a9a1bf8698e86149b91',
 'study/crm/tests/browser-vault-task-snapshot.cjs': '0afe721148502118744c47f0920a440effd915806d1da029721944e1b0db6ee2',
 'study/crm/tests/fixtures/agent-tools/build.mjs': '673224923bead9a950a7d587aacf934e3ffe9fa20d547dbeb4cf9531a2be44e5',
 'study/crm/tests/fixtures/agent-tools/expected.json': 'e1cdf1e9c357b9571f3f36a99a71c4f5d6914757a0453eec2cad68e0dd62f896',
 'study/crm/tests/fixtures/agent-tools/vault-many.json': 'fec7c42b3eb8ff1fe7de43d73a43e3ea731c801fe692fd921564e8fa546d7403',
 'study/crm/tests/fixtures/agent-tools/vault-o03.json': 'e85176ccfd1a092f65d4ddd85a86b9fea7744134ea28650586f8b6d201e7ef3d',
 'study/crm/tests/fixtures/decisions.json': '84688badaf987f990d466e8d00f2809cdc5a65996fc79d45a5b577e46074e5c5',
 'study/crm/tests/fixtures/repos.json': 'ae01b8fc8f56a49f00b00b99bdbbc1b92ba7d756fecb903c78f7c9efe33affe8',
 'study/crm/tests/fixtures/team.json': '0098bf66aecbac33d3b9fe67256b8c2bbc3d928c3dca341314b92ecaa00a2ce0',
 'study/crm/tests/form-tools.test.mjs': 'b400fed0f76af4b7c6f9d98d19cf6bc16e6afd05b0008fbf34eee2b5c66c5dfb',
 'study/crm/tests/lib/go.cjs': 'e955bfd62cefa1a9ac22448654fccf9a542283cb7a5b64dea9b5a5def1a86b3b',
 'study/crm/tests/llm.test.mjs': 'ae578784a1811f9c1f668144a7dbf0f0e1a914d2359a2103f42b6469b015017b',
 'study/crm/tests/nav-tools.test.mjs': '64405d2c52aa3390f797179c828d17a782f6113a6e8f62d6793e282603819727',
 'study/crm/tests/task-deadlines.test.mjs': '885c0b623b662e667d046a237a965741a69b9bd655ba136bd203e6f48bc95782',
 'study/crm/tests/task-proposal-path.test.mjs': '5df8290bbc3cdb7308a769df8d7d5c4f70d9a4796c6c7f5783e407b7b2552a04',
 'study/crm/tests/task-tools.test.mjs': 'cb80d1818b0f4397665d884beb9f18fde0f9ed707ac00393fd772a1822e505e7',
 'study/crm/vault-app/admin.html': '63a05466659c823dbfbabcc49b5ea9be560de5d5f9d14abf3788f48ce3514f75',
 'study/crm/vault-app/app.html': 'a8eb9c98942dbd5fd2dee0e2f1143f37a94322672c272d45c922f0f680581062',
 'study/crm/vault-app/build.mjs': 'c5fc9921c9a29ec73d504876923b59287b2b463ac49c27b9921b63c6f23a501d'}
for name, expected in pins.items():
    if sha256(Path(name).read_bytes()).hexdigest() != expected:
        raise ValueError('Unexpected input revision for ' + name)

app = Path('crm/vault-app/app.html')
base, layout, panel = [(Path(d) / app).read_text().splitlines(True) for d in ('dev', 'layout', 'study')]
result = ''.join(panel)
changes = []
for tag, i, j, start, end in SequenceMatcher(None, base, layout, autojunk=False).get_opcodes():
    if tag == 'equal':
        continue
    changes.append(tag)
    before, after = ''.join(base[i:j]), ''.join(layout[start:end])
    if tag == 'insert':
        # The count buttons carry navigation IDs in the study. Anchor on
        # the preceding manifest line so that the full button code survives.
        before = base[i-1]
        after = before + after
    if result.count(before) != 1:
        raise ValueError('Ambiguous layout change')
    result = result.replace(before, after, 1)
if changes != ['replace','replace','replace','insert','replace','delete']:
    raise ValueError('Unexpected layout delta')
if "data-stat-view" not in result or 'versionsByListing' not in result:
    raise ValueError('Missing task panel behavior')
out = Path('combined')
out.mkdir()
(out/'crm/team/keys').mkdir(parents=True)
for name in pins:
    path = Path(name)
    source = path.parts[0]
    target = out / path.relative_to(source)
    if source == 'dev' or target == out / app:
        continue
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open('xb') as stream:
        stream.write(path.read_bytes())
(out/app).write_text(result)
print('Verified', len(pins), 'inputs. Applied six layout changes on the study copy.')
