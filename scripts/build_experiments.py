import shutil, pathlib
src = pathlib.Path('/workspace')
dst = pathlib.Path('/workspace/virtual-sound-lab')
A = '/home/box/agent-data/agents/bd083e9c-3fd8-4cb0-9626-bfefc714ed94/attachments/'
names = {'01-master-prd.html':'9fd8fc9b5198ee1969d7f4e2512905ddd02e3b5a3d38e46b23f79a79cca7fc16.html','02-diagnostics.html':'1e85c6a51a2ed9b1ff15360066d49b8d356e063598980bceb9914e077731b879.html','03-hearing-assessment.html':'eccc952da23f325311be308a4aa1eb8d57d453489500f3580b618628534c0777.html','04-entrainment.html':'9cd46348e07f8472645b1132d2ddfc1768bac9cc4cfd8ba105d2fb203ea3f898.html','05-dual-frequency-lab.html':'4e91f73f4594cda7da626708a6ed8fd649edf3227345afa297d9c9ac38d6d1f3.html'}
(dst/'source').mkdir(exist_ok=True)
for n,h in names.items(): shutil.copyfile(A+h, dst/'source'/n)
def bar(href, label, code, extra=''):
    return ('<style>'+extra+'.vsl-return{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px 14px;padding:10px 16px;background:#0d1113;border-bottom:1px solid #29363a;font:15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#9aabb0}'
            '.vsl-return a{color:#5eead4;text-decoration:none;font-weight:600;min-height:32px;display:inline-flex;align-items:center}.vsl-return a:focus-visible{outline:2px solid #fff;outline-offset:2px}.vsl-return span{font-size:13px;letter-spacing:.04em}</style>'
            f'<nav class="vsl-return" aria-label="Virtual Sound Laboratory"><a href="{href}">\u2190 {label}</a><span>Virtual Sound Laboratory \u00b7 {code}</span></nav>')
s = (dst/'source/03-hearing-assessment.html').read_text()
assert s.count('<body>')==1
s = s.replace('<body>', '<body>'+bar('index.html#diagnostics','Diagnostics','E.01'),1)
(dst/'hearing-assessment.html').write_text(s)
s = (dst/'source/05-dual-frequency-lab.html').read_text()
assert s.count('</style><main>')==1
s = s.replace('</style><main>', '</style>'+bar('index.html#entrainment','Entrainment','E.02','select{max-width:100%}')+'<main>',1)
(dst/'dual-frequency-lab.html').write_text(s)
print('ok')
