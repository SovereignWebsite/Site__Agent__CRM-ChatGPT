"""Create a synthetic viewer study in a new directory. No network or source writes."""
from pathlib import Path
from hashlib import sha256

# Only these inputs from trusted exports are needed. Verify before creating output.
PINS = {
    'dev/crm/llm/agent.mjs': 'fe618dff313d2f90b2b823430be2c22061a847af028fad6a4cfab2fdc82eab7f',
    'dev/crm/llm/llm.mjs': 'fc97d1bd58eaf783d43125ed2e0a7e8ab5ce89134f2318625af3fbc7ea23a6b9',
    'dev/crm/llm/tools.mjs': '7a97502539a942346cc01d585e16c127d8c37973e79bf9c7115445d92a24220a',
    'dev/crm/model/crm.mjs': '6f343c097e281434890866b953d1bc989d710c8c15aa6b9ca6f49d4710b38c56',
    'dev/crm/site/demo/twin.json': '9888011d316831cf257ea593ae97cdfd14d9647b2cd1014207e9957b747182f4',
    'dev/crm/vault-app/build.mjs': 'c5fc9921c9a29ec73d504876923b59287b2b463ac49c27b9921b63c6f23a501d',
    'dev/crm/vault-app/admin.html': '63a05466659c823dbfbabcc49b5ea9be560de5d5f9d14abf3788f48ce3514f75',
    'dev/crm/tests/agent-tools.test.mjs': '7c2d768c9c901b884cdd18bab7e25cc30e2eca6d586be4816627c21addeb6e11',
    'dev/crm/tests/agent.test.mjs': '75fd6667ff5759364f7d3fd9cd6f93f2eb6eaa84a9221a9a1bf8698e86149b91',
    'dev/crm/tests/fixtures/agent-tools/build.mjs': '673224923bead9a950a7d587aacf934e3ffe9fa20d547dbeb4cf9531a2be44e5',
    'dev/crm/tests/fixtures/agent-tools/expected.json': 'e1cdf1e9c357b9571f3f36a99a71c4f5d6914757a0453eec2cad68e0dd62f896',
    'dev/crm/tests/fixtures/agent-tools/vault-many.json': 'fec7c42b3eb8ff1fe7de43d73a43e3ea731c801fe692fd921564e8fa546d7403',
    'dev/crm/tests/fixtures/agent-tools/vault-o03.json': 'e85176ccfd1a092f65d4ddd85a86b9fea7744134ea28650586f8b6d201e7ef3d',
    'dev/crm/tests/fixtures/decisions.json': '84688badaf987f990d466e8d00f2809cdc5a65996fc79d45a5b577e46074e5c5',
    'dev/crm/tests/fixtures/repos.json': 'ae01b8fc8f56a49f00b00b99bdbbc1b92ba7d756fecb903c78f7c9efe33affe8',
    'dev/crm/tests/fixtures/team.json': '0098bf66aecbac33d3b9fe67256b8c2bbc3d928c3dca341314b92ecaa00a2ce0',
    'dev/crm/tests/form-tools.test.mjs': 'b400fed0f76af4b7c6f9d98d19cf6bc16e6afd05b0008fbf34eee2b5c66c5dfb',
    'dev/crm/tests/llm.test.mjs': 'ae578784a1811f9c1f668144a7dbf0f0e1a914d2359a2103f42b6469b015017b',
    'dev/crm/tests/nav-tools.test.mjs': '64405d2c52aa3390f797179c828d17a782f6113a6e8f62d6793e282603819727',
    'branch/crm/tests/task-deadlines.test.mjs': '885c0b623b662e667d046a237a965741a69b9bd655ba136bd203e6f48bc95782',
    'dev/crm/tests/task-proposal-path.test.mjs': '5df8290bbc3cdb7308a769df8d7d5c4f70d9a4796c6c7f5783e407b7b2552a04',
    'dev/crm/tests/task-tools.test.mjs': '5bf88e27480aa097b61ffe5ee86d391c16a24b554a6882f83f7ee5bef2248410',
    'branch/crm/vault-app/app.html': '7b0f418a7bf4bfdbe19731ae6f4f2b64360767862c444e86e673b1b99d3ec644',
    'branch/crm/llm/panel.mjs': '1cde744b6622cff421dceca21a10a22b480acee1987a0fcbc64ab9fa79c20236',
    'branch/crm/tests/browser-vault-task-reads.py': '2ec1c6611b218bca946d81a1bd46fb2dd4f9a51c6a64330598e59e6862e6ff29',
    'branch/crm/tests/browser-vault-task-refresh.py': 'b755022780e4a414fb6c60e65045331e080f083175e7450752d7fb9b70d79a19',
}
sources = {}
for name, digest in PINS.items():
    path = Path(name)
    data = path.read_bytes()
    if sha256(data).hexdigest() != digest:
        raise ValueError(f'Unexpected input revision for {path}')
    sources[path.relative_to(path.parts[0])] = data

# Transfer the reviewed task calendar and ordering block only. Check the
# result against the model independently reproduced in round 39.
model = Path('crm/model/crm.mjs')
base = sources[model]
candidate = (Path('branch') / model).read_bytes()
if sha256(candidate).hexdigest() != 'a658342694054ec3f5acbf8c7b6370161adbb458040358174092f6a41e4efa5a':
    raise ValueError('Unexpected PR model')
end = b'function answerTaskFiles('
start = b'// org-task0025 (1 Dec 2026): initiative?'
block = candidate[candidate.index(b'// Last millisecond of a recorded UTC day.'):candidate.index(end)]
sources[model] = base[:base.index(start)] + block + base[base.index(end):]
if sha256(sources[model]).hexdigest() != '0520e13b681707c41331cb2a0317069a5fd85f79df0f65be717f64e4413905ea':
    raise ValueError('Unexpected task model result')


def edit(text, old, new, count=1):
    if text.count(old) != count:
        raise ValueError(f'Unexpected match count for {old}')
    return text.replace(old, new)

# PR viewer and panel are paired through taskCopySignal. The helper below
# exists only in the disposable viewer. No site files are changed.
panel = Path('crm/llm/panel.mjs')
s = sources[panel].decode()
s = edit(s, 'llm.headLine(state)', 'llm.headLine(state, provider)')
s = edit(s, 'controller = new AbortController(); go.disabled = true; stop.hidden = false;',
         'controller = new AbortController(); busy();', 2)
anchor = '  const go = '
s = edit(s, anchor, """  function busy() {
    if (doc.activeElement === go) q.focus();
    go.disabled = true;
    stop.hidden = false;
  }
""" + anchor)
# Keep dev's form intact for the site. Insert review controls only in the
# opted-in viewer, so Tab after the question can reach a restored copy.
s = edit(s, '}, reviewCopy, go, stop)), hello', '}, go, stop)), hello')
marker = '  // The vault viewer opts in'
s = edit(s, marker, '  if (agent?.taskCopySignal) go.before(reviewCopy);\n\n' + marker)
# Dev's tool still says Confirm. Adapt only its fixed instruction in the
# card, leaving titles, steps, the raw tool event and the copy unchanged.
anchor = '    const number = signal ? ++draftNumber : 0;'
s = edit(s, anchor, anchor + """
    const words = (p.words || '').split('\\n');
    if (signal && words[3] === 'Confirm shows text to copy. It does not save the task or reserve the ID.') {
      words[3] = 'Choose “Show draft text” to review the copy. This does not save the task or reserve the ID.';
    }""")
s = edit(s, "el('pre', { class: 'ask-context' }, p.words || '')",
         "el('pre', { class: 'ask-context' }, words.join('\\n'))")
# An ordinary task or site proposal has no copy-only contract.
s = edit(s, "else if (r?.copy && p.kind === 'task')", "else if (r?.copy && signal)")
sources[panel] = s.encode()
out = Path('study')
out.mkdir()
(out / 'crm/team/keys').mkdir(parents=True)
for name, data in sources.items():
    target = out / name
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open('xb') as stream:
        stream.write(data)
print(len(PINS) + 1, 'verified inputs, disposable study created')
