"""Rebuild the two experiment pages from the preserved originals in source/.
Only a return bar (and, for E.02, a select max-width cap that prevents 11 px overflow at 390 px) is inserted."""
import pathlib
dst = pathlib.Path(__file__).resolve().parent.parent
def bar(href, label, code, extra=''):
    return ('<style>'+extra+'.vsl-return{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px 14px;padding:10px 16px;background:#0d1113;border-bottom:1px solid #29363a;font:15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#9aabb0}'
            '.vsl-return a{color:#5eead4;text-decoration:none;font-weight:600;min-height:32px;display:inline-flex;align-items:center}.vsl-return a:focus-visible{outline:2px solid #fff;outline-offset:2px}.vsl-return span{font-size:13px;letter-spacing:.04em}</style>'
            f'<nav class="vsl-return" aria-label="Virtual Sound Laboratory"><a href="{href}">\u2190 {label}</a><span>Virtual Sound Laboratory \u00b7 {code}</span></nav>')
s = (dst/'source/03-hearing-assessment.html').read_text()
assert s.count('<body>') == 1
(dst/'hearing-assessment.html').write_text(s.replace('<body>', '<body>'+bar('index.html#diagnostics','Diagnostics','E.01'), 1))
s = (dst/'source/05-dual-frequency-lab.html').read_text()
assert s.count('</style><main>') == 1
(dst/'dual-frequency-lab.html').write_text(s.replace('</style><main>', '</style>'+bar('index.html#entrainment','Entrainment','E.02','select{max-width:100%}')+'<main>', 1))
print('ok')
