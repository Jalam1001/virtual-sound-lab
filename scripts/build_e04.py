"""Build the E04 — Auditory Therapeutics structure from the supplied files in source/e04-structure/.

Integration only. The supplied entrance page, seven section placeholders and the shared research
database are copied with their content unchanged. The only additions are:
  * entrance: a link from "Virtual Sound Laboratory" back to the Therapeutics tab, and the supplied
    poster placed at the top of <main>, above the header and the seven section links;
  * section placeholders: a "Laboratory" link back to the Therapeutics tab in the top return line;
  * research database: a small return bar (E04 entrance, Therapeutics tab) inserted after <body>.
Published sections (E04.01) are copied verbatim from source/e04-01/ and the entrance card for
sections 01 and 02 are set to Available; E04.02 lives only in
therapeutics/sections/02-music-as-medicine/ and is left untouched, so rerunning this script does not restore the placeholder.
Rerunning this script reproduces the same output. It does not touch index.html or any other module.
"""
import pathlib, shutil

# Completed sections, copied verbatim from their own archived source.

R = pathlib.Path(__file__).resolve().parent.parent
SRC = R / 'source' / 'e04-structure'
DST = R / 'therapeutics'
PUBLISHED = {'01-science-of-sound-and-healing': R / 'source' / 'e04-01'}
# E04.02–E04.07 are stored only once, in place; the build never rewrites them (tests check recorded SHA-256 values).
IN_PLACE = {'02-music-as-medicine', '03-frequency-and-vibrational-therapeutics', '04-human-voice',
            '05-sound-sleep-and-restoration', '06-traditional-and-cross-cultural-sound-healing', '07-personalized-sound-therapeutics'}

NAV_CSS = ('<style>.e04-labnav{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;margin:0 0 14px;font-size:.86rem}'
           '.e04-labnav a{color:var(--accent);display:inline-flex;align-items:center;min-height:44px}'
           '.e04-poster{margin:0 0 18px}.e04-poster a{display:block}'
           '.e04-poster img{display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:18px}'
           '.top .e04-links{display:flex;flex-wrap:wrap;gap:4px 16px}.top .e04-links a{display:inline-flex;align-items:center;min-height:44px}'
           '</style>')

POSTER = ('<figure class="e04-poster"><a href="assets/e04-auditory-therapeutics-poster.png" title="Open the full-size poster (PNG, 1536 × 1024)">'
          '<picture><source type="image/webp" srcset="assets/e04-auditory-therapeutics-poster-768.webp 768w, assets/e04-auditory-therapeutics-poster-1536.webp 1536w" '
          'sizes="(min-width: 1032px) 968px, calc(100vw - 26px)">'
          '<img id="e04-poster" src="assets/e04-auditory-therapeutics-poster.png" width="1536" height="1024" decoding="async" '
          'alt="Auditory Therapeutics poster: “Virtual Sound Laboratory · E04 — Auditory Therapeutics. Sound · Music · Vibration · Human Response”, showing a woman in headphones with her eyes closed, a glowing neural network and brain above her, flowing sound waves and a cymatic pattern.">'
          '</picture></a></figure>')

def once(s, old, new, where):
    assert s.count(old) == 1, (where, old, s.count(old))
    return s.replace(old, new, 1)

# entrance
s = (SRC / 'index.html').read_text(encoding='utf-8')
s = once(s, '</style></head>', NAV_CSS + '</style></head>', 'entrance css')
s = once(s, '<div class="top"><span>Virtual Sound Laboratory</span><a href="#references">Research database</a></div>',
         '<div class="top"><span><a href="../index.html#therapeutics">← Virtual Sound Laboratory</a></span>'
         '<span class="e04-links"><a href="#references">Research database</a></span></div>' + POSTER, 'entrance top')
(DST / 'index.html').write_text(s, encoding='utf-8')

# E04.01 published: section 01 status Planned -> Available (only this card)
old01 = 'href="sections/01-science-of-sound-and-healing/index.html" aria-label="Science of Sound and Healing — planned"><span class="num">01</span><div><h3>Science of Sound and Healing</h3><p>Neural pathways · reward · emotion · autonomic regulation</p><span class="state">Planned</span>'
s = (DST / 'index.html').read_text(encoding='utf-8')
s = once(s, old01, old01.replace('— planned', '— available').replace('>Planned<', '>Available<'), 'entrance 01 status')
(DST / 'index.html').write_text(s, encoding='utf-8')

# E04.02 published: section 02 status Planned -> Available (only this card)
old02 = 'href="sections/02-music-as-medicine/index.html" aria-label="Music as Medicine — planned"><span class="num">02</span><div><h3>Music as Medicine</h3><p>Clinical evidence · pain · mental health · rehabilitation</p><span class="state">Planned</span>'
s = (DST / 'index.html').read_text(encoding='utf-8')
s = once(s, old02, old02.replace('— planned', '— available').replace('>Planned<', '>Available<'), 'entrance 02 status')
(DST / 'index.html').write_text(s, encoding='utf-8')

# E04.03 published: section 03 status Planned -> Available (only this card)
old03 = 'href="sections/03-frequency-and-vibrational-therapeutics/index.html" aria-label="Frequency and Vibrational Therapeutics — planned"><span class="num">03</span><div><h3>Frequency and Vibrational Therapeutics</h3><p>Entrainment · resonance · cymatics · vibration</p><span class="state">Planned</span>'
s = (DST / 'index.html').read_text(encoding='utf-8')
s = once(s, old03, old03.replace('— planned', '— available').replace('>Planned<', '>Available<'), 'entrance 03 status')
(DST / 'index.html').write_text(s, encoding='utf-8')

# E04.04 published: section 04 status Planned -> Available (only this card)
old04 = 'href="sections/04-human-voice/index.html" aria-label="The Human Voice as a Therapeutic Instrument — planned"><span class="num">04</span><div><h3>The Human Voice as a Therapeutic Instrument</h3><p>Humming · singing · chanting · breath</p><span class="state">Planned</span>'
s = (DST / 'index.html').read_text(encoding='utf-8')
s = once(s, old04, old04.replace('— planned', '— available').replace('>Planned<', '>Available<'), 'entrance 04 status')
(DST / 'index.html').write_text(s, encoding='utf-8')

# E04.05 published: section 05 status Planned -> Available (only this card)
old05 = '<a class="node" href="sections/05-sound-sleep-and-restoration/index.html" aria-label="Sound, Sleep and Restoration — planned"><span class="num">05</span><div><h3>Sound, Sleep and Restoration</h3><p>Relaxation · sleep architecture · acoustic environment</p><span class="state">Planned</span>'
s = (DST / 'index.html').read_text(encoding='utf-8')
s = once(s, old05, old05.replace('— planned', '— available').replace('>Planned<', '>Available<'), 'entrance 05 status')
(DST / 'index.html').write_text(s, encoding='utf-8')

# E04.06 published: section 06 status Planned -> Available (only this card)
old06 = '<a class="node" href="sections/06-traditional-and-cross-cultural-sound-healing/index.html" aria-label="Traditional and Cross-Cultural Sound Healing — planned"><span class="num">06</span><div><h3>Traditional and Cross-Cultural Sound Healing</h3><p>Raga · Sufi · Armenian · Indigenous traditions</p><span class="state">Planned</span>'
s = (DST / 'index.html').read_text(encoding='utf-8')
s = once(s, old06, old06.replace('— planned', '— available').replace('>Planned<', '>Available<'), 'entrance 06 status')
(DST / 'index.html').write_text(s, encoding='utf-8')

# E04.07 published: section 07 status Planned -> Available (only this card)
old07 = '<a class="node" href="sections/07-personalized-sound-therapeutics/index.html" aria-label="Personalized Sound Therapeutics — planned"><span class="num">07</span><div><h3>Personalized Sound Therapeutics</h3><p>Musical affinity · response · exposure · assessment</p><span class="state">Planned</span>'
s = (DST / 'index.html').read_text(encoding='utf-8')
s = once(s, old07, old07.replace('— planned', '— available').replace('>Planned<', '>Available<'), 'entrance 07 status')
(DST / 'index.html').write_text(s, encoding='utf-8')

# approved change: entry 2.2 private link removed from the database, so the entrance count of original URLs is 42 -> 41
s = (DST / 'index.html').read_text(encoding='utf-8')
s = once(s, '37 original archive entries · 42 original URLs · 44 supplementary evidence records', '37 original archive entries · 41 original URLs · 44 supplementary evidence records', 'entrance original URL count')
(DST / 'index.html').write_text(s, encoding='utf-8')

# sections
for d in sorted((SRC / 'sections').iterdir()):
    if d.name in PUBLISHED or d.name in IN_PLACE:
        continue  # completed section: installed from its own source folder below
    s = (d / 'index.html').read_text(encoding='utf-8')
    s = once(s, '</style></head>', NAV_CSS + '</style></head>', d.name)
    s = once(s, '<a class="back" href="../../index.html">← Auditory Therapeutics</a>',
             '<div class="e04-labnav"><a class="back" style="margin-bottom:0" href="../../index.html">← Auditory Therapeutics</a>'
             '<a href="../../../index.html#therapeutics">Virtual Sound Laboratory · Therapeutics</a></div>', d.name)
    (DST / 'sections' / d.name).mkdir(parents=True, exist_ok=True)
    (DST / 'sections' / d.name / 'index.html').write_text(s, encoding='utf-8')

# research database
s = (SRC / 'E04-auditory-therapeutics-research.html').read_text(encoding='utf-8')
bar = ('<style>.e04-return{display:flex;flex-wrap:wrap;gap:4px 18px;align-items:center;max-width:900px;margin:auto;padding:6px 18px;font:15px/1.4 system-ui,sans-serif}'
       '.e04-return a{display:inline-flex;align-items:center;min-height:44px}</style>'
       '<nav class="e04-return" aria-label="E04 navigation"><a href="index.html">← E04 — Auditory Therapeutics</a>'
       '<a href="../index.html#therapeutics">Virtual Sound Laboratory · Therapeutics</a></nav>')
s = once(s, '<body>', '<body>' + bar, 'database')
# release finalization: outdated 'implementation deferred' statement replaced (records unchanged)
s = once(s, 'Research-to-design mapping only; implementation deliberately deferred until the evidence base is approved.', 'Research-to-design mapping; related interactive models and observation tools are published in E04 sections 01–07.', 'database deferred statement')
# approved change: entry 2.2 private Cymatics Tone Lab link replaced by an open link to E04.01 (original URL count 42 -> 41)
s = once(s, '<h3>2.2 Cymatics Tone Lab &amp; Accompanying Video</h3><small>2026-11-12</small> <span class="tag">Unresolved</span><p>Neither custom site nor accompanying video could be retrieved through web access. Retain as a possible existing visualization; validate the actual simulation before reuse.</p>',
         '<h3>2.2 Cymatics Tone Lab &amp; Accompanying Video</h3><small>2026-11-12</small> <span class="tag">Related source recovered</span><p>The original private site was replaced by an open, modified version in E04.01. Retain as a possible existing visualization; validate the actual simulation before reuse.</p>', 'database 2.2 note')
s = once(s, '<a href="https://cymatics-' + 'tone-lab-2684.jalam1001.chatgpt.site" target="_blank" rel="noopener noreferrer">https://cymatics-' + 'tone-lab-2684.jalam1001.chatgpt.site</a>',
         '<a href="sections/01-science-of-sound-and-healing/index.html">Open version: E04.01 — Science of Sound and Healing</a>', 'database 2.2 link')
s = once(s, '<strong>42</strong><small>original links</small>', '<strong>41</strong><small>original links</small>', 'database original links count')
(DST / 'E04-auditory-therapeutics-research.html').write_text(s, encoding='utf-8')

shutil.copyfile(SRC / 'README.md', DST / 'STRUCTURE-README.md')

# published sections: supplied files copied verbatim (index.html and assets/poster.png)
for name, src in PUBLISHED.items():
    d = DST / 'sections' / name
    (d / 'assets').mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src / 'index.html', d / 'index.html')
    shutil.copyfile(src / 'poster.png', d / 'assets' / 'poster.png')
print('E04 built')
