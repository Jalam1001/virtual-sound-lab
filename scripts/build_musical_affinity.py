import pathlib
R = pathlib.Path('/workspace/virtual-sound-lab'); M = R/'musical-affinity'
GH = 'https://github.com/Jalam1001/virtual-sound-lab/tree/main/musical-affinity/'
def page(title, desc, crumb, body, root='../../'):
    tabs = ''.join(f'<a href="{root}index.html#{h}"{" aria-current=\"page\" class=\"on\"" if h=="musical-affinity" else ""}>{n}</a>' for h,n in [('diagnostics','Diagnostics'),('entrainment','Entrainment'),('musical-affinity','Musical Affinity'),('therapeutics','Therapeutics')])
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
    <nav class="crumbs" aria-label="Breadcrumb"><a href="{root}index.html">Virtual Sound Laboratory</a><span aria-hidden="true">›</span><a class="up" href="{root}index.html#musical-affinity">Module 03 — Musical Affinity</a><span aria-hidden="true">›</span><span aria-current="page">{crumb}</span></nav>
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
LEGEND = '''      <div class="card">
        <h3>Evidence labels</h3>
        <p>Content added to this part will be labeled so that each statement's status is clear:</p>
        <ul class="legend-ev">
          <li><span class="ev ev-established">Established finding</span> Supported by published, peer-reviewed research; cited in the references.</li>
          <li><span class="ev ev-exploratory">Exploratory observation</span> A result from this laboratory's own measurements, not yet replicated or peer-reviewed.</li>
          <li><span class="ev ev-hypothesis">Unverified hypothesis</span> A proposed mechanism or explanation that has not been demonstrated.</li>
        </ul>
      </div>'''
def deliv(items):
    li = ''.join(f'\n          <li><span class="what">{w} <span class="fmt">· {f}</span><span class="path">{p}</span></span><span class="status forthcoming">Forthcoming — not yet published</span></li>' for w,f,p in items)
    return f'<ul class="deliverables">{li}\n        </ul>'
A_BODY = f'''      <div class="module-head">
        <p class="eyebrow">Module 03 · Part A</p>
        <h2>Part A — Literature Review</h2>
        <p class="lede">A multidisciplinary examination of musical affinity encompassing acoustics, mathematical structures, nonlinear dynamics, auditory neuroscience, neurobiology of pleasure, psychology, cultural influences and the science of musical popularity. The review synthesizes established findings from controlled experiments and large-scale population studies while distinguishing demonstrated mechanisms from emerging hypotheses.</p>
      </div>
      <p class="note" id="status-note">No literature review content has been published yet. The items below are planned deliverables, not research findings.</p>
      <div class="grid two">
        <div class="card">
          <h3>Scope</h3>
          <p>The literature review will combine previously investigated physical, biological and psychological mechanisms with published population-scale research on musical preferences and popularity.</p>
          <p>Scientific references are kept on their own page, separate from the narrative review.</p>
        </div>
        <div class="card">
          <h3>Deliverables</h3>
          {deliv([('Short summary','HTML','part-a-literature/summary.html'),('Comprehensive literature review','HTML','part-a-literature/literature-review.html'),('Scientific references','HTML','part-a-literature/references.html'),('Scientific overview poster','PNG','part-a-literature/part-a-overview.png')])}
        </div>
      </div>
{LEGEND}
      <div class="sibling">
        <a class="btn ghost back" href="../../index.html#musical-affinity">← Module 03 overview</a>
        <a class="btn ghost next" href="../part-b-experiments/">Part B — Laboratory Experiments →</a>
      </div>'''
B_BODY = f'''      <div class="module-head">
        <p class="eyebrow">Module 03 · Part B</p>
        <h2>Part B — Laboratory Experiments</h2>
        <p class="lede">An evolving experimental investigation of musical recordings using computational sound analysis. Selected compositions are examined through waveform analysis, frequency spectra, harmonic structures, rhythmic characteristics, modulation and other measurable acoustic properties. Comparative visualizations, numerical measurements and experimental reports connect practical observations with established scientific research.</p>
      </div>
      <p class="note" id="status-note">No experiments have been published yet. The items below are planned deliverables and the structure that will hold them, not results.</p>
      <div class="grid two">
        <div class="card">
          <h3>Deliverables</h3>
          {deliv([('Short summary','HTML','part-b-experiments/summary.html'),('Experimental reports','HTML','part-b-experiments/experiments/&lt;id&gt;/index.html'),('References, methodology and supporting data','HTML','part-b-experiments/methods-data.html'),('Experimental overview poster','PNG','part-b-experiments/part-b-overview.png')])}
        </div>
        <div class="card">
          <h3>Experiments</h3>
          <p id="experiment-registry">No experiments published yet.</p>
          <p>Each experiment will have its own report page, with its numerical datasets, analysis scripts and comparative plots kept in dedicated folders:</p>
          <ul>
            <li><a href="{GH}part-b-experiments/experiments">experiments/</a> — one folder per experiment report</li>
            <li><a href="{GH}part-b-experiments/data">data/</a> — numerical datasets (CSV/JSON)</li>
            <li><a href="{GH}part-b-experiments/scripts">scripts/</a> — analysis scripts</li>
            <li><a href="{GH}part-b-experiments/plots">plots/</a> — comparative plots and figures</li>
          </ul>
          <p class="hint">Naming conventions are documented in each folder's README on GitHub.</p>
        </div>
      </div>
      <div class="card">
        <h3>Analysis tools</h3>
        <p>Acoustic measurements can be made with the independent <a href="https://jalam1001.github.io/pocket-sound-lab/">Pocket Sound Lab</a> (<a href="https://github.com/Jalam1001/pocket-sound-lab">repository</a>). Its analytical capabilities are not duplicated here; any integration will be defined by future experimental requirements.</p>
      </div>
{LEGEND}
      <div class="sibling">
        <a class="btn ghost back" href="../../index.html#musical-affinity">← Module 03 overview</a>
        <a class="btn ghost prev" href="../part-a-literature/">← Part A — Literature Review</a>
      </div>'''
(M/'part-a-literature').mkdir(parents=True, exist_ok=True)
(M/'part-b-experiments').mkdir(parents=True, exist_ok=True)
(M/'part-a-literature/index.html').write_text(page('Part A — Literature Review','Module 03 Musical Affinity, Part A: literature review infrastructure and forthcoming deliverables.','Part A — Literature Review', A_BODY))
(M/'part-b-experiments/index.html').write_text(page('Part B — Laboratory Experiments','Module 03 Musical Affinity, Part B: laboratory experiment infrastructure and forthcoming deliverables.','Part B — Laboratory Experiments', B_BODY))
(M/'index.html').write_text('''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Module 03 — Musical Affinity · Virtual Sound Laboratory</title>
<link rel="canonical" href="https://jalam1001.github.io/virtual-sound-lab/#musical-affinity">
<meta http-equiv="refresh" content="0; url=../index.html#musical-affinity">
<style>body{background:#0d1113;color:#e8eef0;font:18px system-ui,sans-serif;padding:24px}a{color:#79d9d0}</style></head>
<body><p>Module 03 — Musical Affinity lives in the Musical Affinity tab: <a href="../index.html#musical-affinity">open Module 03</a>.</p></body></html>
''')
print('ok')
