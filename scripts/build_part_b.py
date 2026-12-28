import pathlib, re, html, shutil
R = pathlib.Path('/workspace/virtual-sound-lab'); M = R/'musical-affinity'; PB = M/'part-b-experiments'; SRC = R/'source'
LIVE = 'https://jalam1001.github.io/virtual-sound-lab/#musical-affinity'
ATT = pathlib.Path('/home/box/agent-data/agents/bd083e9c-3fd8-4cb0-9626-bfefc714ed94/attachments')
# publication key -> (source archive name, attachment hash, output file, short label)
PUBS = [
 ('summary','10-module-03-part-b-summary.html','1b2ec242d479938c1060a57f294b6393ef88dd03222a98d873d6d6236168c6d8','summary.html','Research overview'),
 ('exp1','11-module-03-part-b-experiment-001.html','d138944418a2bf9418013f6563bab2dba4d92134bb7e6a780a287ee9fac5f3e0','experiment-001.html','EXP-001'),
 ('exp2','12-module-03-part-b-experiment-002.html','b22e2466130ae135e0518fb025ef1f3751a04121599b42c85891e804d6acc74b','experiment-002.html','EXP-002'),
 ('exp3','13-module-03-part-b-experiment-003.html','9aafdb5ba5cd9ab6d302519d70d7851106264b51fe95d4dfc053b0d53aae80a9','experiment-003.html','EXP-003'),
 ('exp4','14-module-03-part-b-experiment-004.html','65d8f58be6308df77ba46bbd39e3a9647e8aaa39b7c98c1df81190afdf97f05a','experiment-004.html','EXP-004'),
 ('arch','15-module-03-part-b-computational-architecture.html','2e0463094f0aad48988907788b20177cd4fe43e8b0db56202ff5b911cc9384da','computational-architecture.html','Supplement'),
]
TITLES = {'exp1':'EXP-001 — Single-Recording Acoustic Characterization','exp2':'EXP-002 — Collection-Wide Acoustic Characterization','exp3':'EXP-003 — Statistical Characterization','exp4':'EXP-004 — Musical Similarity and Acoustic Pattern Discovery','arch':'Local-First, AI-Assisted Scientific Computing Architecture','summary':'Research overview'}
for key, arch, h, out, lab in PUBS:
    dst = SRC/arch
    if not dst.exists(): shutil.copyfile(ATT/(h+'.html'), dst)

def page(title, desc, crumbs, body, root='../../'):
    tabs = ''.join(f'<a href="{root}index.html#{hh}"{" aria-current=\"page\" class=\"on\"" if hh=="musical-affinity" else ""}>{n}</a>' for hh,n in [('diagnostics','Diagnostics'),('entrainment','Entrainment'),('musical-affinity','Musical Affinity'),('therapeutics','Therapeutics')])
    crumb = ''.join(f'<span aria-hidden="true">›</span>{c}' for c in crumbs)
    return f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0d1113">
  <meta name="color-scheme" content="dark">
  <meta name="description" content="{desc}">
  <title>{title} · Musical Affinity · Virtual Sound Laboratory</title>
  <link rel="icon" href="{root}icons/icon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="{root}css/app.css">
</head>
<body>
  <header class="top">
    <div class="brand">
      <span class="logo" aria-hidden="true"><svg viewBox="0 0 28 28"><path d="M2 14h3l2-7 3 14 3-18 3 20 3-14 2 5h5" fill="none" stroke="#5eead4" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg></span>
      <div>
        <h1><a class="home" href="{root}index.html">Virtual Sound Laboratory</a></h1>
        <p class="sub">Sound, human physiology, health and vitality · v0.1.0</p>
      </div>
    </div>
    <nav class="tabs" aria-label="Research modules">{tabs}</nav>
  </header>
  <main>
    <nav class="crumbs" aria-label="Breadcrumb"><a href="{root}index.html">Virtual Sound Laboratory</a><span aria-hidden="true">›</span><a class="up" href="{root}index.html#musical-affinity">Module 03 — Musical Affinity</a>{crumb}</nav>
{body}
  </main>
  <footer class="foot">
    <nav aria-label="Related projects">
      <a href="https://jalam1001.github.io/virtual-light-panel/">Virtual Light Panel</a>
      <a href="https://jalam1001.github.io/pocket-sound-lab/">Pocket Sound Lab</a>
      <a href="https://jalam1001.github.io/human-vitality-healthspan/">Human Vitality &amp; Healthspan</a>
      <a href="https://jalam1001.github.io/bio/">Javed Alam's Bio</a>
      <a href="https://github.com/Jalam1001/virtual-sound-lab">GitHub repository</a>
    </nav>
    <p>Research and education instrument, not a medical device. No diagnostic or therapeutic claims. No accounts, analytics, cookies or stored personal data.</p>
    <p class="ver">Virtual Sound Laboratory · v0.1.0</p>
  </footer>
</body>
</html>
'''

def split_source(t):
    main = re.search(r'<main>(.*)</main>', t, re.S).group(1)
    # header block: either <header>...</header> or leading <small>..</small><h1>..</h1><p>..</p>
    m = re.match(r'\s*<header>(.*?)</header>', main, re.S)
    if m:
        head, rest = m.group(1), main[m.end():]
    else:
        m = re.match(r'\s*(<small>.*?</small><h1>.*?</h1>(?:<p>[^<]*</p>)?)', main, re.S)
        head, rest = m.group(1), main[m.end():]
    eyebrow = re.search(r'<small>(.*?)</small>', head, re.S).group(1)
    h1 = re.search(r'<h1>(.*?)</h1>', head, re.S).group(1)
    tag = re.search(r'<p[^>]*>(.*?)</p>', head, re.S)
    return eyebrow, h1, (tag.group(1) if tag else None), rest

def adapt(rest):
    n = 0
    # first image becomes the prominent graphical abstract figure if it is not already in a figure
    rest = rest.strip()
    if rest.startswith('<img'):
        end = rest.index('>') + 1
        rest = '<figure class="graphical-abstract">' + rest[:end] + '</figure>' + rest[end:]
    elif rest.startswith('<figure>'):
        rest = '<figure class="graphical-abstract">' + rest[len('<figure>'):]
    # wide tables scroll inside their own box
    rest = re.sub(r'(?<!<div class="scroll">)<table>', '<div class="scroll table-wrap"><table>', rest)
    rest = re.sub(r'</table>(?!</div>)', '</table></div>', rest)
    # live absolute link to this site -> relative (works locally and on Pages)
    rest = rest.replace('href="' + LIVE + '"', 'href="../../index.html#musical-affinity"')
    # data-URI images: decode off the main thread
    rest = re.sub(r'<img (?![^>]*decoding=)', '<img decoding="async" ', rest)
    return rest

ORDER = ['summary','exp1','exp2','exp3','exp4','arch']
OUT = {k:o for k,_,_,o,_ in PUBS}
def pubnav(key):
    i = ORDER.index(key); items = []
    if key != 'summary': items.append(('to-overview','summary.html','← Research overview'))
    if i > 1: items.append(('prev', OUT[ORDER[i-1]], '← ' + TITLES[ORDER[i-1]]))
    if i < len(ORDER)-1: items.append(('next', OUT[ORDER[i+1]], ('Start with ' if key=='summary' else '') + TITLES[ORDER[i+1]] + ' →'))
    items.append(('to-part-b','./','Part B — Experimental Research'))
    items.append(('back','../../index.html#musical-affinity','← Module 03 overview'))
    links = '\n'.join(f'        <a class="btn ghost {c}" href="{h}">{t}</a>' for c,h,t in items)
    return f'      <nav class="sibling pub-nav" aria-label="Part B publication navigation">\n{links}\n      </nav>'

for key, arch, h, out, lab in PUBS:
    t = (SRC/arch).read_text(encoding='utf-8')
    eyebrow, h1, tag, rest = split_source(t)
    body = adapt(rest)
    lede = f'\n        <p class="lede pub-tag">{tag}</p>' if tag else ''
    crumbs = ['<a class="pb" href="./">Part B — Experimental Research</a>']
    if key != 'summary': crumbs.append('<a class="ov" href="summary.html">Research overview</a>')
    crumbs.append(f'<span aria-current="page">{lab}</span>')
    B = f'''      <div class="module-head pub-head">
        <p class="eyebrow">{eyebrow}</p>
        <h2>{h1}</h2>{lede}
      </div>
      <article class="card pub" id="publication" data-source="source/{arch}">
{body}
      </article>
{pubnav(key)}'''
    title = re.sub(r'<[^>]+>','',h1)
    (PB/out).write_text(page(title, html.escape('Module 03 Musical Affinity, Part B: ' + re.sub(r'<[^>]+>','',h1)), crumbs, B), encoding='utf-8')

# ---------- Part B landing ----------
LEDE = 'An evolving experimental investigation of musical recordings using computational sound analysis. Selected compositions are examined through waveform analysis, frequency spectra, harmonic structures, rhythmic characteristics, modulation and other measurable acoustic properties. Comparative visualizations, numerical measurements and experimental reports connect practical observations with established scientific research.'
def item(href, code, title, status, cls='published'):
    return f'''          <li><a href="{href}"><span class="code">{code}</span><span class="t">{title}</span></a><span class="status {cls}">{status}</span></li>'''
IDX = f'''      <div class="module-head">
        <p class="eyebrow">Module 03 · Part B</p>
        <h2>Part B — Experimental Research</h2>
        <p class="lede">{LEDE}</p>
      </div>
      <figure class="poster" id="pb-intro-image">
        <a href="../assets/module-03-overview.png" title="Open the full-size poster (PNG, 1536 × 1024)">
          <picture>
            <source type="image/webp" srcset="../assets/module-03-overview-768.webp 768w, ../assets/module-03-overview-1280.webp 1280w" sizes="(min-width: 1100px) 1068px, calc(100vw - 24px)">
            <img id="pb-poster" src="../assets/module-03-overview.png" width="1536" height="1024" decoding="async" fetchpriority="high" alt="Overview poster for Module 03 — Musical Affinity: “From the Physics of Sound to the Science of Musical Popularity”. Four panels show the Physical, Biological, Psychological and Collective dimensions of musical affinity, above the module's two components, Part A — Literature Review and Part B — Laboratory Experiments.">
          </picture>
        </a>
        <figcaption class="caption">Module 03 overview poster. <a href="../assets/module-03-overview.png">Open full size (PNG, 2.1 MB)</a></figcaption>
      </figure>

      <a class="card overview-card" id="pb-overview" href="summary.html">
        <span class="code">Research overview</span>
        <strong>Musical Affinity — Experimental Research</strong>
        <span class="d">The central overview of Part B: the research question, the completed computational investigations, the planned behavioral and predictive studies, and how evidence is labeled.</span>
        <span class="part-foot"><span class="status published">Published</span><span class="btn">Open the research overview</span></span>
      </a>
      <section class="card pb-list" id="pb-phase-1" aria-labelledby="h-phase-1">
        <h3 id="h-phase-1">Phase I — Completed experimental research</h3>
        <ol class="pub-list">
{item('experiment-001.html','EXP-001','Single-Recording Acoustic Characterization','Published')}
{item('experiment-002.html','EXP-002','Collection-Wide Acoustic Characterization','Published')}
{item('experiment-003.html','EXP-003','Statistical Characterization','Published')}
{item('experiment-004.html','EXP-004','Musical Similarity and Acoustic Pattern Discovery','Published')}
        </ol>
        <p class="hint" id="exp34-note">EXP-003 and EXP-004 are distinct scientific investigations derived from the same computational execution; they are not independently executed computational runs.</p>
      </section>
      <section class="card pb-list" id="pb-supplement" aria-labelledby="h-supplement">
        <h3 id="h-supplement">Supplementary publication</h3>
        <ol class="pub-list">
{item('computational-architecture.html','Methodological supplement','Local-First, AI-Assisted Scientific Computing Architecture','Published')}
        </ol>
        <p class="hint">A methodological publication documenting the computational workflow; it is not an experiment.</p>
      </section>
      <section class="card pb-list" id="pb-phase-2" aria-labelledby="h-phase-2">
        <h3 id="h-phase-2">Phase II — Future experimental research</h3>
        <ul class="planned-list">
          <li id="exp-005"><span class="code">EXP-005</span><strong>Musical Affinity and Personal Preference</strong><span class="status forthcoming">Planned</span><p>Investigate relationships between measurable acoustic characteristics and individual musical preferences using appropriate behavioral and listening data.</p></li>
          <li id="exp-006"><span class="code">EXP-006</span><strong>Predictive Modeling</strong><span class="status forthcoming">Planned</span><p>Investigate whether acoustic characteristics and personal preference data can predict musical affinity for unfamiliar recordings.</p></li>
        </ul>
        <p class="hint">No results or publication pages exist yet for these planned experiments.</p>
      </section>
      <div class="card" id="pb-tools">
        <h3>Analysis tools</h3>
        <p>Acoustic measurements were made with the independent Pocket Sound Lab: <a href="https://jalam1001.github.io/pocket-sound-lab/app/#live">Pocket Sound Lab application</a> · <a href="https://github.com/Jalam1001/pocket-sound-lab">repository</a>. Its analytical capabilities are not duplicated here.</p>
      </div>
      <div class="sibling">
        <a class="btn ghost back" href="../../index.html#musical-affinity">← Module 03 overview</a>
        <a class="btn ghost prev" href="../part-a-literature/">← Part A — Literature Review</a>
        <a class="btn ghost next" href="summary.html">Research overview →</a>
      </div>'''
(PB/'index.html').write_text(page('Part B — Experimental Research','Module 03 Musical Affinity, Part B: experimental research publications.',['<span aria-current="page">Part B — Experimental Research</span>'], IDX), encoding='utf-8')
print('ok')
