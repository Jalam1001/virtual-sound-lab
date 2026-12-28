import pathlib, re, html, shutil
R = pathlib.Path('/workspace/virtual-sound-lab'); M = R/'musical-affinity'; PA = M/'part-a-literature'
SRC = R/'source'
GHB = 'https://github.com/Jalam1001/virtual-sound-lab/blob/main/musical-affinity/part-a-literature/VERIFICATION.md'
VERIFIED = '27 December 2026'

def page(title, desc, crumbs, body, canonical=None, root='../../'):
    tabs = ''.join(f'<a href="{root}index.html#{h}"{" aria-current=\"page\" class=\"on\"" if h=="musical-affinity" else ""}>{n}</a>' for h,n in [('diagnostics','Diagnostics'),('entrainment','Entrainment'),('musical-affinity','Musical Affinity'),('therapeutics','Therapeutics')])
    canon = f'\n  <link rel="canonical" href="{canonical}">' if canonical else ''
    crumb = ''.join(f'<span aria-hidden="true">›</span>{c}' for c in crumbs)
    return f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0d1113">
  <meta name="color-scheme" content="dark">
  <meta name="description" content="{desc}">
  <title>{title} · Musical Affinity · Virtual Sound Laboratory</title>{canon}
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

POSTER = '''      <figure class="poster" id="pa-poster-fig">
        <a href="../assets/module-03-part-a-poster.png" title="Open the full-size poster (PNG, 1536 × 1024)">
          <picture>
            <source type="image/webp" srcset="../assets/module-03-part-a-poster-768.webp 768w, ../assets/module-03-part-a-poster-1280.webp 1280w" sizes="(min-width: 1100px) 1068px, calc(100vw - 24px)">
            <img id="pa-poster" src="../assets/module-03-part-a-poster.png" width="1536" height="1024" decoding="async" fetchpriority="high" alt="Part A poster, “From Sound to Superstars: The Science of Musical Attraction and Collective Popularity”. Four linked panels read Acoustic Structure (frequency and spectrum, harmonics and timbre, rhythm and tempo, modulation and structure), Auditory Processing (auditory analysis, neural synchronization, entrainment and resonance, nonlinear responses), Pleasure and Learned Preferences (emotion and pleasure, anticipation and reward, memory and familiarity, learning and experience) and Collective Attention (social influence, cumulative advantage, algorithmic amplification, cultural conditioning). A heavy-tailed popularity curve shows a superstar (winner-take-most) at the head and the long tail of most songs. A key-findings box cites Rosen, 1981; Taleb, 2007; and Salganik et al., 2006 (14,341 participants). Footer notes: resonance hypotheses require testing; popularity is not acoustic quality; heavy tails are not always power laws.">
          </picture>
        </a>
        <figcaption class="caption">Part A poster. <a href="../assets/module-03-part-a-poster.png">Open full size (PNG, 2.1 MB)</a></figcaption>
      </figure>'''

# ---------- references data ----------
REFS = [
 ('Acoustics and auditory foundations', [
  ('oppenheim-2010','Oppenheim, A. V., &amp; Schafer, R. W. (2010). <i>Discrete-Time Signal Processing</i> (3rd ed.). Pearson.','Supplementary textbook: Fourier analysis, filtering and digital signal processing.',['https://search.worldcat.org/isbn/9780131988422']),
  ('plomp-1965','Plomp, R., &amp; Levelt, W. J. M. (1965). Tonal consonance and critical bandwidth. <i>Journal of the Acoustical Society of America</i>, <i>38</i>(4), 548–560.','Supplementary experimental foundation for roughness and consonance.',['https://doi.org/10.1121/1.1909741']),
  ('large-1999','Large, E. W., &amp; Jones, M. R. (1999). The dynamics of attending: How people track time-varying events. <i>Psychological Review</i>, <i>106</i>(1), 119–159.','Supplementary theoretical foundation for oscillatory attention and timing.',['https://doi.org/10.1037/0033-295X.106.1.119']),
 ]),
 ('Neural synchronization and auditory responses', [
  ('tal-2017','Tal, I., Large, E. W., Rabinovitch, E., Wei, Y., Schroeder, C. E., Poeppel, D., &amp; Zion Golumbic, E. (2017). Neural entrainment to the beat: The “missing-pulse” phenomenon. <i>Journal of Neuroscience</i>, <i>37</i>(26), 6331–6341.','Neural representation of inferred musical pulse.',['https://pmc.ncbi.nlm.nih.gov/articles/PMC5490067/','https://doi.org/10.1523/JNEUROSCI.2500-16.2017']),
  ('orozco-perez-2020','Orozco Perez, H. D., Dumas, G., &amp; Lehmann, A. (2020). Binaural beats through the auditory pathway: From brainstem to connectivity patterns. <i>eNeuro</i>, <i>7</i>(2), ENEURO.0232-19.2020.','Comparison of auditory responses to binaural and monaural beats.',['https://doi.org/10.1523/ENEURO.0232-19.2020']),
  ('ingendoh-2023','Ingendoh, R. M., Posny, E. S., &amp; Heine, A. (2023). Binaural beats to entrain the brain? A systematic review of the effects of binaural beat stimulation on brain oscillatory activity, and the implications for psychological research and intervention. <i>PLOS ONE</i>, <i>18</i>(5), e0286023.','Mixed evidence and methodological limitations of binaural entrainment.',['https://doi.org/10.1371/journal.pone.0286023']),
 ]),
 ('Pleasure and cultural learning', [
  ('salimpoor-2011','Salimpoor, V. N., Benovoy, M., Larcher, K., Dagher, A., &amp; Zatorre, R. J. (2011). Anatomically distinct dopamine release during anticipation and experience of peak emotion to music. <i>Nature Neuroscience</i>, <i>14</i>(2), 257–262.','Reward and anticipation during musical pleasure.',['https://doi.org/10.1038/nn.2726']),
  ('mcdermott-2016','McDermott, J. H., Schultz, A. F., Undurraga, E. A., &amp; Godoy, R. A. (2016). Indifference to dissonance in native Amazonians reveals cultural variation in music perception. <i>Nature</i>, <i>535</i>(7613), 547–550.','Cultural variation in consonance preferences.',['https://doi.org/10.1038/nature18635']),
 ]),
 ('Population-scale musical popularity', [
  ('interiano-2018','Interiano, M., Kazemi, K., Wang, L., Yang, J., Yu, Z., &amp; Komarova, N. L. (2018). Musical trends and predictability of success in contemporary songs in and out of the top charts. <i>Royal Society Open Science</i>, <i>5</i>(5), 171274.','Large-scale analysis of UK releases and chart success.',['https://doi.org/10.1098/rsos.171274']),
  ('askin-2017','Askin, N., &amp; Mauskapf, M. (2017). What makes popular culture popular? Product features and optimal differentiation in music. <i>American Sociological Review</i>, <i>82</i>(5), 910–944.','Musical distinctiveness and chart performance.',['https://doi.org/10.1177/0003122417728662']),
 ]),
 ('Power laws and superstar economics', [
  ('clauset-2009','Clauset, A., Shalizi, C. R., &amp; Newman, M. E. J. (2009). Power-law distributions in empirical data. <i>SIAM Review</i>, <i>51</i>(4), 661–703.','Statistical testing of power laws against alternatives.',['https://arxiv.org/abs/0706.1062','https://doi.org/10.1137/070710111']),
  ('rosen-1981','Rosen, S. (1981). The economics of superstars. <i>American Economic Review</i>, <i>71</i>(5), 845–858.','Scalable markets and disproportionate rewards.',['https://www.jstor.org/stable/1803469']),
  ('frank-cook-1995','Frank, R. H., &amp; Cook, P. J. (1995). <i>The Winner-Take-All Society</i>. Free Press.','Rank-dependent rewards and market concentration; related journal treatment below.',['https://search.worldcat.org/isbn/9780028740344']),
  ('frank-cook-2013','Frank, R. H., &amp; Cook, P. J. (2013). Winner-take-all markets. <i>Studies in Microeconomics</i>, <i>1</i>(2), 131–154.','Supplementary journal treatment of skewed rewards.',['https://doi.org/10.1177/2321022213501254']),
  ('taleb-2007','Taleb, N. N. (2007). <i>The Black Swan: The Impact of the Highly Improbable</i>. Random House.','Extremistan, scalable activities and rare outcomes.',['https://search.worldcat.org/isbn/9781400063512']),
  ('taleb-2004','Taleb, N. N. (2004). The roots of unfairness: The Black Swan in arts and literature. <i>Literary Research/Recherche littéraire</i>, <i>21</i>(41–42), 241–254.','Supplementary article directly addressing unequal artistic recognition. Previously listed as a second draft of November 2004; the journal publication details are confirmed from the journal’s archived issue at Library and Archives Canada. First link: the archived article, reached through the archive’s notice page. Second link: the same published article, opened directly.',['https://epe.lac-bac.gc.ca/100/201/300/literary_research-ef/no41-42/articles/article11.html','https://epe.lac-bac.gc.ca/100/201/300/literary_research-ef/no41-42/articles/article11.html?nodisclaimer=1']),
 ]),
 ('Cumulative advantage and social influence', [
  ('merton-1968','Merton, R. K. (1968). The Matthew effect in science. <i>Science</i>, <i>159</i>(3810), 56–63.','Cumulative recognition as a conceptual analogy.',['https://doi.org/10.1126/science.159.3810.56']),
  ('barabasi-1999','Barabási, A.-L., &amp; Albert, R. (1999). Emergence of scaling in random networks. <i>Science</i>, <i>286</i>(5439), 509–512.','Preferential attachment in growing networks.',['https://doi.org/10.1126/science.286.5439.509']),
  ('salganik-2006','Salganik, M. J., Dodds, P. S., &amp; Watts, D. J. (2006). Experimental study of inequality and unpredictability in an artificial cultural market. <i>Science</i>, <i>311</i>(5762), 854–856.','Controlled music-market experiment with 14,341 participants.',['https://pubmed.ncbi.nlm.nih.gov/16469928/','https://doi.org/10.1126/science.1121066']),
  ('salganik-watts-2008','Salganik, M. J., &amp; Watts, D. J. (2008). Leading the herd astray: An experimental study of self-fulfilling prophecies in an artificial cultural market. <i>Social Psychology Quarterly</i>, <i>71</i>(4), 338–355.','Controlled manipulation of displayed popularity.',['https://doi.org/10.1177/019027250807100404']),
 ]),
]
CITES = [
 ('Tal and colleagues (2017)','tal-2017'),('Orozco Perez and colleagues (2020)','orozco-perez-2020'),('Ingendoh and colleagues (2023)','ingendoh-2023'),
 ('Salimpoor and colleagues (2011)','salimpoor-2011'),('McDermott and colleagues (2016)','mcdermott-2016'),('Interiano and colleagues (2018)','interiano-2018'),
 ('Askin and Mauskapf (2017)','askin-2017'),('Clauset, Shalizi and Newman (2009)','clauset-2009'),('Rosen (1981)','rosen-1981'),('Frank and Cook (1995)','frank-cook-1995'),
 ('Taleb (2007)','taleb-2007'),('Merton (1968)','merton-1968'),('Barabási and Albert (1999)','barabasi-1999'),('Salganik, Dodds and Watts (2006)','salganik-2006'),
 ('Salganik and Watts (2008)','salganik-watts-2008'),('Salganik and Watts, 2008','salganik-watts-2008'),
]
cited = {'summary': set(), 'review': set()}
def link_cites(s, which):
    for text, rid in CITES:
        if text in s:
            cited[which].add(rid)
            s = s.replace(text, f'<a class="cite" href="references.html#{rid}">{text}</a>')
    return s

def slug(t):
    return re.sub(r'[^a-z0-9]+','-', re.sub(r'^\d+\.\s*','',html.unescape(t).lower())).strip('-')

def extract(fn):
    t = (SRC/fn).read_text()
    head = re.search(r'<header>(.*?)</header>', t, re.S).group(1)
    h1 = re.search(r'<h1>(.*?)</h1>', head).group(1)
    sub = re.search(r'</h1><p>(.*?)</p>', head).group(1)
    body = re.search(r'</header>(.*?)<footer>', t, re.S).group(1).strip()
    foot = re.search(r'<footer>(.*?)</footer>', t, re.S).group(1)
    return h1, sub, body, foot

def sections(body, which):
    toc = []
    def h(m):
        title = m.group(1); sid = 'sec-' + slug(title); toc.append((sid, title))
        return f'\n        <h3 id="{sid}">{title}</h3>\n        '
    body = re.sub(r'\s*<h2>(.*?)</h2>', h, body)
    body = body.replace('</p><p>', '</p>\n        <p>').replace('</p>\n<p>','</p>\n        <p>')
    return link_cites(body, which), toc

MI = lambda x: f'<mi>{x}</mi>'
PR_INLINE = '<math alttext="P(r) = C r^{-\\alpha}"><mi>P</mi><mo stretchy="false">(</mo><mi>r</mi><mo stretchy="false">)</mo><mo>=</mo><mi>C</mi><msup><mi>r</mi><mrow><mo>−</mo><mi mathvariant="normal" class="gk">α</mi></mrow></msup></math>'
def block(inner, alt, label):
    return f'<span class="eq" role="group" aria-label="{label}"><math display="block" alttext="{alt}">{inner}</math></span>'
PHASE = block('<mfrac><mrow><mi>d</mi><mi mathvariant="normal" class="gk">θ</mi></mrow><mrow><mi>d</mi><mi>t</mi></mrow></mfrac><mo>=</mo><mi mathvariant="normal" class="gk">ω</mi><mo>+</mo><mi>K</mi><mspace width="0.17em"></mspace><mi>sin</mi><mo stretchy="false">(</mo><mi mathvariant="normal">Ω</mi><mi>t</mi><mo>−</mo><mi mathvariant="normal" class="gk">θ</mi><mo stretchy="false">)</mo><mo>,</mo>', 'd theta / dt = omega + K sin(Omega t - theta)', 'Phase model equation')
PR_BLOCK = block('<mi>P</mi><mo stretchy="false">(</mo><mi>r</mi><mo stretchy="false">)</mo><mo>=</mo><mi>C</mi><msup><mi>r</mi><mrow><mo>−</mo><mi mathvariant="normal" class="gk">α</mi></mrow></msup><mo>,</mo>', 'P(r) = C r^{-alpha}', 'Rank-frequency model')
SHARE = block('<msub><mi>S</mi><mi>k</mi></msub><mo>=</mo><mfrac><mrow displaystyle="true"><munderover><mo>∑</mo><mrow><mi>r</mi><mo>=</mo><mn>1</mn></mrow><mi>k</mi></munderover><msup><mi>r</mi><mrow><mo>−</mo><mi mathvariant="normal" class="gk">α</mi></mrow></msup></mrow><mrow displaystyle="true"><munderover><mo>∑</mo><mrow><mi>r</mi><mo>=</mo><mn>1</mn></mrow><mi>N</mi></munderover><msup><mi>r</mi><mrow><mo>−</mo><mi mathvariant="normal" class="gk">α</mi></mrow></msup></mrow></mfrac>', 'S_k = sum_{r=1}^{k} r^{-alpha} / sum_{r=1}^{N} r^{-alpha}', 'Share of attention captured by the first k products')

def must_replace(s, a, b):
    assert s.count(a) == 1, (a, s.count(a)); return s.replace(a, b)

def nav(items):
    return '      <nav class="sibling article-nav" aria-label="Part A navigation">\n' + '\n'.join(f'        <a class="btn ghost {c}" href="{h}">{t}</a>' for c,h,t in items) + '\n      </nav>'

def head_block(h2, lede):
    return f'''      <div class="module-head">
        <p class="eyebrow">Module 03 — Musical Affinity · Part A — Literature Review</p>
        <h2>{h2}</h2>
        <p class="lede">{lede}</p>
      </div>'''

# ---------- short article ----------
h1, sub, body, foot = extract('07-module-03-part-a-summary-revised.html')
body = must_replace(body, 'P(r) = Cr<sup>−α</sup>', PR_INLINE)
sbody, stoc = sections(body, 'summary')
foot = must_replace(foot, 'will be maintained in the separate Part A scientific references deliverable', 'are maintained on the separate Part A <a href="references.html">scientific references</a> page')
DELIV = [('Short scientific article','HTML','summary.html','summary.html'),('Comprehensive scientific article','HTML','literature-review.html','literature-review.html'),('Scientific references','HTML','references.html','references.html'),('Part A scientific poster','PNG','../assets/module-03-part-a-poster.png','musical-affinity/assets/module-03-part-a-poster.png')]
deliv = ''.join(f'\n          <li><span class="what"><a href="{h}">{w}</a> <span class="fmt">· {f}</span><span class="path">{p}</span></span><span class="status published">Published</span></li>' for w,f,h,p in DELIV)
S_BODY = f'''{head_block(h1 + ' — Short scientific article', sub + '. The primary entry point to Part A: the full narrative summary, with links to the comprehensive article and the scientific references.')}
{POSTER}
      <article class="card article" id="short-article" aria-labelledby="short-title">
        <h3 class="visually-hidden" id="short-title">{h1}</h3>
        {sbody}
        <p class="article-foot">{foot}</p>
      </article>
{nav([('to-review','literature-review.html','Read the comprehensive article →'),('to-refs','references.html','Scientific references →'),('back','../../index.html#musical-affinity','← Module 03 overview')])}
      <div class="card" id="pa-deliverables">
        <h3>Part A deliverables</h3>
        <ul class="deliverables">{deliv}
        </ul>
        <p class="hint">Bibliographic verification log: <a href="{GHB}">VERIFICATION.md</a>. Part B — Laboratory Experiments is published separately: <a class="next" href="../part-b-experiments/">Part B →</a></p>
      </div>'''
CANON = 'https://jalam1001.github.io/virtual-sound-lab/musical-affinity/part-a-literature/summary.html'
crumbs_s = ['<a class="pa" href="./">Part A — Literature Review</a>','<span aria-current="page">Short article</span>']
s_html = page('Part A — Short scientific article', 'Module 03 Musical Affinity, Part A: short scientific article on musical affinity, from acoustic structure to collective popularity.', crumbs_s, S_BODY, canonical=CANON)
(PA/'summary.html').write_text(s_html)
(PA/'index.html').write_text(s_html)

# ---------- comprehensive article ----------
h1c, subc, bodyc, footc = extract('08-module-03-part-a-comprehensive-review.html')
bodyc = must_replace(bodyc, 'An illustrative phase model is dθ/dt = ω + K sin(Ωt − θ), where', 'An illustrative phase model is ' + PHASE + ' where')
bodyc = must_replace(bodyc, 'A rank-frequency model is P(r) = Cr<sup>−α</sup>, where', 'A rank-frequency model is ' + PR_BLOCK + ' where')
bodyc = must_replace(bodyc, 'the sum of r<sup>−α</sup> from rank 1 to k divided by the corresponding sum from 1 to N.', 'the sum of r<sup>−α</sup> from rank 1 to k divided by the corresponding sum from 1 to N:' + SHARE)
bodyc = bodyc.replace('sampled digitally as x[n].', 'sampled digitally as <var>x</var>[<var>n</var>].')
cbody, ctoc = sections(bodyc, 'review')
footc = must_replace(footc, 'belong in the separate references deliverable. Bibliographic and source-level verification remains pending;', f'are on the separate <a href="references.html">scientific references</a> page. Bibliographic and source-level verification was completed on {VERIFIED} (<a href="{GHB}">verification log</a>);')
toc = ''.join(f'\n          <li><a href="#{sid}">{t}</a></li>' for sid,t in ctoc)
C_BODY = f'''{head_block(h1c, subc + '.')}
{POSTER}
      <nav class="card toc" id="toc" aria-labelledby="toc-title">
        <h3 id="toc-title">Contents</h3>
        <ol>{toc}
          <li class="toc-refs"><a href="references.html">Scientific references (separate page)</a></li>
        </ol>
      </nav>
      <article class="card article" id="comprehensive-article" aria-labelledby="toc-title">
        {cbody}
        <p class="article-foot">{footc}</p>
      </article>
{nav([('to-short','summary.html','← Short article'),('to-refs','references.html','Scientific references →'),('back','../../index.html#musical-affinity','← Module 03 overview')])}'''
crumbs_c = ['<a class="pa" href="summary.html">Part A — Literature Review</a>','<span aria-current="page">Comprehensive article</span>']
(PA/'literature-review.html').write_text(page('Part A — Comprehensive scientific article','Module 03 Musical Affinity, Part A: comprehensive interdisciplinary literature review, from acoustic structure to collective popularity.', crumbs_c, C_BODY))

# ---------- references ----------
ids = [r[0] for _,sec in REFS for r in sec]
allc = cited['summary'] | cited['review']
assert allc <= set(ids), allc - set(ids)
def where(rid):
    w = [n for n,k in (('short article','summary'),('comprehensive article','review')) if rid in cited[k]]
    return ('Cited in the ' + ' and '.join(w) + '.') if w else 'Supplementary source; not cited in the articles.'
secs = ''
for name, items in REFS:
    lis = ''
    for rid, cit, note, urls in items:
        links = ' '.join(f'<a href="{u}">{u}</a>' for u in urls)
        lis += f'\n          <li id="{rid}"><p class="ref-cit">{cit}</p><p class="ref-note">{note} <span class="ref-where">{where(rid)}</span></p><p class="ref-links">{links}</p></li>'
    secs += f'\n      <section class="card refs" aria-labelledby="h-{slug(name)}">\n        <h3 id="h-{slug(name)}">{name}</h3>\n        <ol>{lis}\n        </ol>\n      </section>'
R_BODY = f'''{head_block('Scientific references', 'Musical affinity: from acoustic structure to collective popularity.')}
      <div class="card" id="refs-intro">
        <p>Bibliography matched to the comprehensive review, with supplementary foundations explicitly identified.</p>
        <p>Every entry was checked on {VERIFIED} against Crossref metadata, doi.org resolution, PubMed or Europe PMC, and publisher, JSTOR, Open Library and WorldCat records. Corrections and the evidence for them are listed in the <a href="{GHB}">verification log</a>. Some publisher sites block automated access; for those, the Crossref record registered for the DOI was used.</p>
        <p class="hint">Author–year citations in the <a href="summary.html">short article</a> and the <a href="literature-review.html">comprehensive article</a> link to the matching entries below.</p>
      </div>{secs}
      <p class="note" id="refs-foot">Conceptual and economic sources do not independently establish a power law for music markets. No new experimental findings are claimed.</p>
{nav([('to-short','summary.html','← Short article'),('to-review','literature-review.html','← Comprehensive article'),('back','../../index.html#musical-affinity','← Module 03 overview')])}'''
crumbs_r = ['<a class="pa" href="summary.html">Part A — Literature Review</a>','<span aria-current="page">References</span>']
(PA/'references.html').write_text(page('Part A — Scientific references','Module 03 Musical Affinity, Part A: verified scientific references for the literature review.', crumbs_r, R_BODY))
print('summary cites', sorted(cited['summary']))
print('review cites', sorted(cited['review']))
print('uncited', [i for i in ids if i not in allc])
print('toc', [s for s,_ in ctoc])
