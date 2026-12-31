// Virtual Sound Lab acceptance tests. Usage: BASE=https://.../virtual-sound-lab/ node vsl-test.js
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/';
const SHOTS = process.env.SHOTS === '1';
const results = [];
function rec(group, name, pass, detail) { results.push({ group, name, pass: !!pass, detail: detail === undefined ? '' : String(detail) }); }

const AUDIO_HOOK = () => {
  window.__audio = { connects: [], gains: [], targets: [], mergers: 0, taps: [] };
  const typeOf = n => n && n.constructor ? n.constructor.name : String(n);
  const origConnect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dst, out, inp) {
    const ctx = this.context;
    window.__audio.connects.push({ src: typeOf(this), dst: typeOf(dst), out: out || 0, inp: inp || 0, t: performance.now() });
    const r = origConnect.apply(this, arguments);
    if (dst === ctx.destination && !this.__tapped) {
      this.__tapped = true;
      try {
        const up = ctx.createGain(); up.__tap = true; up.channelCount = 2; up.channelCountMode = 'explicit'; up.channelInterpretation = 'speakers';
        const sp = ctx.createChannelSplitter(2);
        const L = ctx.createAnalyser(), R = ctx.createAnalyser();
        L.fftSize = R.fftSize = 32768; L.smoothingTimeConstant = R.smoothingTimeConstant = 0;
        origConnect.call(this, up); origConnect.call(up, sp); origConnect.call(sp, L, 0); origConnect.call(sp, R, 1);
        window.__audio.taps.push({ node: this, L, R, sr: ctx.sampleRate });
      } catch (e) {}
    }
    return r;
  };
  const origCG = (window.AudioContext || window.webkitAudioContext).prototype.createGain;
  AudioContext.prototype.createGain = function () { const g = origCG.call(this); window.__audio.gains.push(g); return g; };
  const origCM = AudioContext.prototype.createChannelMerger;
  AudioContext.prototype.createChannelMerger = function () { window.__audio.mergers++; return origCM.apply(this, arguments); };
  const origSTAT = AudioParam.prototype.setTargetAtTime;
  AudioParam.prototype.setTargetAtTime = function (v) { window.__audio.targets.push(v); return origSTAT.apply(this, arguments); };
  window.__peaks = (i, freqs) => {
    const tap = window.__audio.taps[i === undefined ? window.__audio.taps.length - 1 : i];
    if (!tap) return null;
    const out = {};
    for (const [ch, an] of [['L', tap.L], ['R', tap.R]]) {
      const d = new Float32Array(an.frequencyBinCount); an.getFloatFrequencyData(d);
      const bw = tap.sr / an.fftSize; out[ch] = {};
      for (const f of freqs) { const b = Math.round(f / bw); out[ch][f] = Math.max(d[b - 1], d[b], d[b + 1]); }
      const td = new Float32Array(an.fftSize); an.getFloatTimeDomainData(td); let pk = 0; for (const x of td) pk = Math.max(pk, Math.abs(x)); out[ch].peak = pk;
    }
    return out;
  };
};


// ---------- Module 03 Part A (Phase 2): published literature review ----------
const PA = 'musical-affinity/part-a-literature/';
const strip = h => h.replace(/<\/?(i|em|b|strong|a|span)\b[^>]*>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const normTxt = t => t.replace(/\s+/g, ' ').trim();
async function doiRegistered(doi) {
  try { const r = await fetch('https://doi.org/api/handles/' + doi); const j = await r.json(); return j.responseCode === 1 ? (j.values || []).filter(v => v.type === 'URL').map(v => v.data.value)[0] || 'registered' : null; } catch (e) { return null; }
}
const PB = 'musical-affinity/part-b-experiments/';
const PB_PAGES = [
  ['summary.html', '10-module-03-part-b-summary.html', 'Research overview'],
  ['experiment-001.html', '11-module-03-part-b-experiment-001.html', 'EXP-001'],
  ['experiment-002.html', '12-module-03-part-b-experiment-002.html', 'EXP-002'],
  ['experiment-003.html', '13-module-03-part-b-experiment-003.html', 'EXP-003'],
  ['experiment-004.html', '14-module-03-part-b-experiment-004.html', 'EXP-004'],
  ['computational-architecture.html', '15-module-03-part-b-computational-architecture.html', 'Architecture supplement']];
const PA_SHA = { 'index.html': '8ae1d9721f4aa37d540ccf2cf6c235252db188277c2c5e446a348a6682e9d135', 'summary.html': '8ae1d9721f4aa37d540ccf2cf6c235252db188277c2c5e446a348a6682e9d135', 'literature-review.html': '3f3afd2cb2c78c8c081323fe3c054571a55031852585a04bc32bb648c59dc13a', 'references.html': '266be5624adf69fbd3e47970079eb4530d38a5e154ea8a5cecd86fd1adcb4db4' };
const linkCache = {};
async function linkStatus(href) {
  const u = href.split('#')[0];
  if (!(u in linkCache)) {
    linkCache[u] = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' } }).then(r => r.status).catch(() => 'ERR');
    if (linkCache[u] === 405 || linkCache[u] === 'ERR') linkCache[u] = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130 Safari/537.36' } }).then(r => r.status).catch(() => 'ERR');
  }
  return linkCache[u];
}
async function partB(mp) {
  const crypto = require('crypto');
  // Part B landing
  const lr = await mp.goto(BASE + PB, { waitUntil: 'load' });
  await mp.evaluate(() => document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; })); await mp.waitForTimeout(800);
  const li = await mp.evaluate(() => {
    const i = document.getElementById('pb-poster'); const first = document.querySelector('main img');
    const r = i ? i.getBoundingClientRect() : null;
    const pick = s => document.querySelector(s);
    return {
      poster: !!i && i.complete && i.naturalWidth > 0 && first === i && r.width > 300 && (i.currentSrc || i.src).includes('module-03-overview'),
      posterBeforeOverview: !!i && !!pick('#pb-overview') && (i.compareDocumentPosition(pick('#pb-overview')) & Node.DOCUMENT_POSITION_FOLLOWING) > 0,
      h2: pick('main h2').innerText,
      lede: pick('.module-head .lede').innerText,
      overview: pick('#pb-overview') && pick('#pb-overview').getAttribute('href') === 'summary.html' && !!pick('#pb-overview .status.published'),
      phase1: [...document.querySelectorAll('#pb-phase-1 a')].map(a => a.getAttribute('href')),
      phase1Pub: document.querySelectorAll('#pb-phase-1 .status.published').length,
      note34: (pick('#exp34-note') || {}).innerText || '',
      supp: [...document.querySelectorAll('#pb-supplement a')].map(a => a.getAttribute('href')),
      suppText: pick('#pb-supplement').innerText,
      p2: ['exp-005', 'exp-006'].map(id => { const e = document.getElementById(id); return e ? { t: e.innerText, a: e.querySelectorAll('a').length, planned: e.querySelector('.status') && e.querySelector('.status').textContent.trim() } : null; }),
      tools: [...document.querySelectorAll('#pb-tools a')].map(a => a.href),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    };
  });
  rec('Part B', 'landing HTTP ' + lr.status() + ': title "Part B — Experimental Research", original Part B lede kept', lr.status() === 200 && li.h2 === 'Part B — Experimental Research' && /^An evolving experimental investigation of musical recordings using computational sound analysis\./.test(li.lede) && /established scientific research\.$/.test(li.lede.trim()));
  rec('Part B', 'existing Part B introductory image (Module 03 overview poster) shown first at the top of the Part B landing, loaded', li.poster && li.posterBeforeOverview);
  rec('Part B', 'landing links the research overview (summary.html, Published)', li.overview);
  rec('Part B', 'Phase I lists EXP-001…EXP-004 (Published) in order', JSON.stringify(li.phase1) === JSON.stringify(['experiment-001.html', 'experiment-002.html', 'experiment-003.html', 'experiment-004.html']) && li.phase1Pub === 4, li.phase1.join(', '));
  rec('Part B', 'EXP-003/EXP-004 described as distinct investigations from the same computational execution', /distinct scientific investigations derived from the same computational execution/.test(li.note34) && /not independently executed/.test(li.note34));
  rec('Part B', 'supplementary publication: computational architecture, not labelled as an experiment', JSON.stringify(li.supp) === JSON.stringify(['computational-architecture.html']) && !/EXP-005|Experiment 005/i.test(li.suppText) && /not an experiment/i.test(li.suppText));
  rec('Part B', 'Phase II: EXP-005 "Musical Affinity and Personal Preference" and EXP-006 "Predictive Modeling" marked Planned, no links', li.p2[0] && li.p2[1] && /Musical Affinity and Personal Preference/.test(li.p2[0].t) && /Predictive Modeling/.test(li.p2[1].t) && li.p2.every(x => x.planned === 'Planned' && x.a === 0));
  rec('Part B', 'Pocket Sound Lab links preserved (repository + app #live)', li.tools.includes('https://github.com/Jalam1001/pocket-sound-lab') && li.tools.includes('https://jalam1001.github.io/pocket-sound-lab/app/#live'), li.tools.join(' '));
  // placeholders removed
  const gone = [];
  for (const f of ['data/README.md', 'scripts/README.md', 'plots/README.md', 'experiments/README.md', 'data/', 'scripts/', 'plots/', 'experiments/', 'methods-data.html', 'part-b-overview.png', 'experiment-005.html', 'experiment-006.html']) { const s = (await fetch(BASE + PB + f + '?v=' + Date.now())).status; if (s !== 404) gone.push(f + ':' + s); }
  rec('Part B', 'obsolete placeholders removed (data/, scripts/, plots/, experiments/, methods-data, poster placeholder) and no EXP-005/006 pages (all 404)', gone.length === 0, gone.join(' ') || 'all 404');
  const order = PB_PAGES.map(p => p[0]);
  const allBad = [], navBad = [], textBad = [], imgBad = [], layoutBad = [], placeBad = [];
  const verbatim = [];
  for (let k = 0; k < PB_PAGES.length; k++) {
    const [file, src, label] = PB_PAGES[k];
    const r = await mp.goto(BASE + PB + file, { waitUntil: 'load' });
    if (!r || r.status() !== 200) { allBad.push(file + ':' + (r && r.status())); continue; }
    await mp.evaluate(() => document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; })); await mp.waitForTimeout(600);
    const srcHtml = await (await fetch(BASE + 'source/' + src)).text();
    const info = await mp.evaluate(([srcHtml]) => {
      const words = root => { const out = []; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('script,style') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT }); let n; while ((n = w.nextNode())) out.push(n.nodeValue); return out.join(' ').replace(/\s+/g, ' ').trim(); };
      const sd = new DOMParser().parseFromString(srcHtml, 'text/html');
      const smain = sd.querySelector('main') || sd.body;
      const head = document.querySelector('.pub-head'), art = document.getElementById('publication');
      const holder = document.createElement('div'); holder.appendChild(head.cloneNode(true)); holder.appendChild(art.cloneNode(true));
      const A = words(smain), B = words(holder);
      const sImgs = [...smain.querySelectorAll('img')].map(i => i.getAttribute('src'));
      const pImgs = [...art.querySelectorAll('img')];
      const vw = document.documentElement.clientWidth;
      const firstImg = art.querySelector('img');
      const links = [...document.querySelectorAll('main a[href], footer a[href]')].map(a => a.href).filter(h => /^https?:/.test(h));
      const svgs = [...document.querySelectorAll('main svg')].map(s => { const b = s.getBoundingClientRect(); return b.width > 0 && b.height > 0; });
      const g = s => { const e = document.querySelector(s); return e ? e.getAttribute('href') : null; };
      return {
        same: A === B, aw: A.split(' ').length, bw: B.split(' ').length,
        firstDiff: A === B ? '' : (() => { let i = 0; while (i < A.length && A[i] === B[i]) i++; return A.slice(Math.max(0, i - 40), i + 40) + ' ⟂ ' + B.slice(Math.max(0, i - 40), i + 40); })(),
        imgsSame: sImgs.length === pImgs.length && sImgs.every((s, i) => s === pImgs[i].getAttribute('src')), nImg: pImgs.length,
        imgsOk: pImgs.every(i => i.complete && i.naturalWidth > 0 && i.getBoundingClientRect().width <= vw + 0.5 && getComputedStyle(i).maxWidth === '100%'),
        svgOk: svgs.every(Boolean), nSvg: svgs.length,
        abstractFirst: !!firstImg && !!firstImg.closest('figure.graphical-abstract') && !art.querySelector('figure.graphical-abstract').previousElementSibling,
        tables: [...art.querySelectorAll('table')].map(t => { const p = t.parentElement; return p.matches('.scroll, .table-wrap') && ['auto', 'scroll'].includes(getComputedStyle(p).overflowX); }),
        overflow: document.documentElement.scrollWidth - vw,
        tab: (document.querySelector('.tabs a[aria-current="page"]') || {}).innerText,
        crumbs: [...document.querySelectorAll('.crumbs a')].map(a => a.getAttribute('href')),
        nav: { ov: g('.pub-nav a.to-overview'), prev: g('.pub-nav a.prev'), next: g('.pub-nav a.next'), pb: g('.pub-nav a.to-part-b'), back: g('.pub-nav a.back') },
        placeholder: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => /(^|\/)(data|scripts|plots|experiments)\/|methods-data|tree\/main\/musical-affinity|experiment-00[56]|\.json$|\.csv$|\.mp3$|\.wav$/.test(h)),
        links
      };
    }, [srcHtml]);
    verbatim.push(label + ' ' + info.aw + '/' + info.bw + ' words, ' + info.nImg + ' img');
    if (!info.same) textBad.push(file + ': ' + info.firstDiff);
    if (!info.imgsSame || !info.imgsOk || !info.svgOk || !info.abstractFirst) imgBad.push(file + JSON.stringify({ same: info.imgsSame, ok: info.imgsOk, svg: info.svgOk, abs: info.abstractFirst }));
    if (info.overflow > 0 || !info.tables.every(Boolean) || info.tab !== 'Musical Affinity') layoutBad.push(file + ' overflow ' + info.overflow + ' tables ' + info.tables.join(','));
    if (info.placeholder.length) placeBad.push(file + ': ' + info.placeholder.join(' '));
    const expPrev = k <= 1 ? null : order[k - 1], expNext = k === order.length - 1 ? null : order[k + 1];
    const navOk = (k === 0 ? info.nav.ov === null : info.nav.ov === 'summary.html') && info.nav.prev === expPrev && info.nav.next === expNext && info.nav.pb === './' && info.nav.back === '../../index.html#musical-affinity' && info.crumbs.includes('../../index.html#musical-affinity') && info.crumbs.includes('./');
    if (!navOk) navBad.push(file + ' ' + JSON.stringify(info.nav));
    for (const h of info.links) { const s = await linkStatus(h); if (!(s >= 200 && s < 300)) allBad.push(file + ' → ' + h + ' ' + s); }
  }
  rec('Part B', 'all six publication pages return HTTP 200 with the VSL header/nav (Musical Affinity active)', !allBad.some(x => /:\d+$|:undefined$/.test(x) && !x.includes('→')) && layoutBad.every(x => !/tab/.test(x)));
  rec('Part B', 'publication text verbatim: normalised text of each supplied source (source/10–15) equals the page text', textBad.length === 0, textBad.join(' | ') || verbatim.join(' · '));
  rec('Part B', 'graphics: every embedded figure identical to the source, loaded (complete, naturalWidth > 0), max-width 100%, graphical abstract first; SVG boxes > 0', imgBad.length === 0, imgBad.join(' | ') || 'ok');
  rec('Part B', 'publications: no data/script/plot/log/audio downloads or methods-data / EXP-005/006 page links', placeBad.length === 0, placeBad.join(' | ') || 'none');
  rec('Part B', 'navigation: overview / previous / next (summary → EXP-001…004 → architecture) / Part B / Module 03 links correct on every page', navBad.length === 0, navBad.join(' | ') || 'ok');
  rec('Part B', 'every link on the six publication pages resolves (2xx)', allBad.length === 0, allBad.join(' | ') || Object.keys(linkCache).length + ' unique links 2xx');
  rec('Part B', 'responsive: no body overflow, tables in horizontal scroll containers (' + mp.viewportSize().width + ' px)', layoutBad.length === 0, layoutBad.join(' | ') || 'ok');
  // click-through
  await mp.goto(BASE + PB, { waitUntil: 'load' }); await mp.click('#pb-overview'); await mp.waitForLoadState('load');
  const c1 = mp.url().endsWith(PB + 'summary.html');
  await mp.click('.pub-nav a.next'); await mp.waitForLoadState('load'); const c2 = mp.url().endsWith('experiment-001.html');
  await mp.click('.pub-nav a.to-overview'); await mp.waitForLoadState('load'); const c3 = mp.url().endsWith('summary.html');
  await mp.goto(BASE + PB + 'computational-architecture.html', { waitUntil: 'load' }); await mp.click('.pub-nav a.back'); await mp.waitForLoadState('load'); await mp.waitForTimeout(200);
  const c4 = mp.url().endsWith('index.html#musical-affinity') && await mp.locator('#panel-musical-affinity').isVisible();
  rec('Part B', 'click-through: landing → overview → EXP-001 → overview; architecture → Module 03 landing', c1 && c2 && c3 && c4, [c1, c2, c3, c4].join(','));
  // summary links every publication
  await mp.goto(BASE + PB + 'summary.html', { waitUntil: 'load' });
  const sl = await mp.$$eval('main a[href]', as => as.map(a => a.getAttribute('href')));
  rec('Part B', 'research overview links all four experiments and the architecture supplement', order.slice(1).every(f => sl.includes(f)), order.slice(1).filter(f => !sl.includes(f)).join(' ') || 'all linked');
  // Part A unchanged
  const paBad = [];
  for (const [f, h] of Object.entries(PA_SHA)) { const b = Buffer.from(await (await fetch(BASE + PA + f + '?v=' + Date.now())).arrayBuffer()); const d = crypto.createHash('sha256').update(b).digest('hex'); if (d !== h) paBad.push(f + ':' + d.slice(0, 12)); }
  rec('Part B', 'Part A pages unchanged apart from the v1.0.0 version label (SHA-256 of all four HTML files)', paBad.length === 0, paBad.join(' ') || 'identical');
}

async function partA(mp) {
  const UA = { 'user-agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Mobile Safari/537.36' };
  const pages = { short: PA + 'summary.html', review: PA + 'literature-review.html', refs: PA + 'references.html' };
  const posterSrc = {};
  for (const [k, path] of Object.entries(pages)) {
    const r = await mp.goto(BASE + path + '?v=' + Date.now(), { waitUntil: 'load' });
    const h2 = await mp.locator('main .module-head h2').innerText();
    const eyebrow = await mp.locator('main .module-head .eyebrow').innerText();
    rec('Part A', k + ': HTTP ' + r.status() + ', Module 03 · Part A heading', r.status() === 200 && /Module 03/i.test(eyebrow) && /Part A/i.test(eyebrow) && h2.length > 5, h2);
    if (k !== 'refs') {
      await mp.waitForFunction(() => { const i = document.getElementById('pa-poster'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 15000 }).catch(() => {});
      const pi = await mp.evaluate(() => { const i = document.getElementById('pa-poster'); const fig = document.getElementById('pa-poster-fig'); const first = document.querySelector('main > .module-head').nextElementSibling; return { src: i.getAttribute('src'), srcset: i.closest('picture').querySelector('source').getAttribute('srcset'), nw: i.naturalWidth, ratio: +(i.getBoundingClientRect().width / i.getBoundingClientRect().height).toFixed(3), fit: getComputedStyle(i).objectFit, top: first === fig, cur: i.currentSrc.split('/').pop(), full: i.closest('a').getAttribute('href') }; });
      posterSrc[k] = pi.src + '|' + pi.srcset;
      rec('Part A', k + ': Part A poster loads at the top, undistorted (1.5:1), links the full-size PNG', pi.nw > 0 && pi.top && Math.abs(pi.ratio - 1.5) < 0.01 && pi.full === '../assets/module-03-part-a-poster.png', JSON.stringify(pi));
      const tr = await mp.locator('a.to-refs').first();
      const [nr] = await Promise.all([mp.waitForNavigation({ waitUntil: 'load' }), tr.click()]);
      rec('Part A', k + ': references link opens references.html (HTTP ' + (nr && nr.status()) + ')', nr && nr.status() === 200 && mp.url().endsWith(PA + 'references.html') && (await mp.locator('main .module-head h2').innerText()) === 'Scientific references');
      await mp.goto(BASE + path, { waitUntil: 'load' });
      await mp.click('.article-nav a.back'); await mp.waitForLoadState('load'); await mp.waitForTimeout(200);
      rec('Part A', k + ': back link returns to the Module 03 landing tab', mp.url().endsWith('index.html#musical-affinity') && await mp.locator('#panel-musical-affinity').isVisible(), mp.url());
      await mp.goto(BASE + path, { waitUntil: 'load' });
      // full text of the supplied article is present
      const srcName = k === 'short' ? 'source/07-module-03-part-a-summary-revised.html' : 'source/08-module-03-part-a-comprehensive-review.html';
      const srcHtml = await (await fetch(BASE + srcName + '?v=' + Date.now())).text();
      const art = normTxt(await mp.locator('article.article').innerText());
      const paras = [...srcHtml.matchAll(/<p>(.*?)<\/p>/gs)].map(m => strip(m[1])).filter(t => t.length > 40 && !/^(Short scientific summary|Comprehensive interdisciplinary)/.test(t));
      const missing = paras.filter(t => { const eq = /P\(r\) = Cr|dθ\/dt|r −α from rank|r−α from rank/.test(t); return eq ? !(art.includes(t.slice(0, 20)) && art.includes(t.slice(-80))) : !art.includes(t); });
      const heads = [...srcHtml.matchAll(/<h2>(.*?)<\/h2>/g)].map(m => strip(m[1]));
      const headsOk = heads.every(h => art.includes(h));
      rec('Part A', k + ': complete supplied article present (' + paras.length + ' paragraphs, ' + heads.length + ' headings, verbatim)', missing.length === 0 && headsOk && paras.length >= (k === 'short' ? 10 : 30), missing.map(t => t.slice(0, 60)).join(' | ') || 'all present');
      // citations link to existing reference anchors
      const cites = await mp.$$eval('a.cite', as => as.map(a => [a.textContent, a.getAttribute('href')]));
      const refsHtml = await (await fetch(BASE + pages.refs + '?v=' + Date.now())).text();
      const badCites = cites.filter(([, h]) => !refsHtml.includes('id="' + h.split('#')[1] + '"'));
      rec('Part A', k + ': ' + cites.length + ' author–year citations link to existing reference entries', cites.length >= (k === 'short' ? 8 : 15) && badCites.length === 0, badCites.map(c => c[0]).join(', ') || 'ok');
    }
    if (k === 'review') {
      const toc = await mp.$$eval('#toc a[href^="#"]', as => as.map(a => a.getAttribute('href')));
      const missingT = await mp.evaluate(ids => ids.filter(h => !document.getElementById(h.slice(1))), toc);
      rec('Part A', 'review: table of contents has 9 section anchors, all resolve', toc.length === 9 && missingT.length === 0, toc.length + ' anchors' + (missingT.length ? ' · missing ' + missingT.join(',') : ''));
      await mp.click('#toc a[href="' + toc[6] + '"]'); await mp.waitForTimeout(500);
      const vis = await mp.evaluate(h => { const e = document.getElementById(h.slice(1)); const r = e.getBoundingClientRect(); const hdr = document.querySelector('header.top').getBoundingClientRect().bottom; return { top: Math.round(r.top), hdr: Math.round(hdr), hash: location.hash }; }, toc[6]);
      rec('Part A', 'review: clicking a TOC entry scrolls its heading into view below the sticky header', vis.hash === toc[6] && vis.top >= vis.hdr - 2 && vis.top < 400, JSON.stringify(vis));
      const eq = await mp.evaluate(() => { const vw = document.documentElement.clientWidth; return [...document.querySelectorAll('.eq')].map(e => { const r = e.getBoundingClientRect(); const m = e.querySelector('math'); return { w: Math.round(r.width), right: Math.round(r.right), vw, mh: Math.round(m.getBoundingClientRect().height), scroll: getComputedStyle(e).overflowX }; }); });
      rec('Part A', 'review: 3 MathML equations render (height > 0), fit the page, scroll horizontally if wider', eq.length === 3 && eq.every(e => e.mh > 10 && e.right <= e.vw && e.scroll === 'auto'), JSON.stringify(eq));
      await mp.click('.article-nav a.to-short'); await mp.waitForLoadState('load');
      rec('Part A', 'review: back link to the short article', mp.url().endsWith(PA + 'summary.html'));
      await mp.goto(BASE + path, { waitUntil: 'load' });
    }
    if (k === 'refs') {
      const ids = await mp.$$eval('.refs li[id]', ls => ls.map(l => l.id));
      const srcRefs = await (await fetch(BASE + 'source/09-module-03-part-a-references.html?v=' + Date.now())).text();
      const srcUrls = [...srcRefs.matchAll(/href="([^"]+)"/g)].map(m => m[1].replace(/&amp;/g, '&'));
      const hrefs = await mp.$$eval('.refs a[href]', as => as.map(a => a.href));
      const REPLACED = { 'https://citeseerx.ist.psu.edu/document?doi=8c0448d143220171802b58bfcbc2eafd59249734&repid=rep1&type=pdf': 'https://epe.lac-bac.gc.ca/100/201/300/literary_research-ef/no41-42/articles/article11.html?nodisclaimer=1' }; // dead link replaced 2026-12-27, see VERIFICATION.md
      const lost = srcUrls.filter(u => !hrefs.includes(REPLACED[u] || u));
      rec('Part A', 'refs: dead CiteSeerX link for Taleb 2004 replaced by the journal article URL', !hrefs.some(h => h.includes('citeseerx')) && hrefs.includes(REPLACED[Object.keys(REPLACED)[0]]));
      rec('Part A', 'refs: 20 entries with anchor ids; every supplied source URL kept (or replaced, as documented)', ids.length === 20 && lost.length === 0, ids.length + ' entries · ' + hrefs.length + ' links' + (lost.length ? ' · missing ' + lost.join(' ') : ''));
      for (const [sel, dest] of [['a.to-short', 'summary.html'], ['a.to-review', 'literature-review.html']]) {
        await mp.click('.article-nav ' + sel); await mp.waitForLoadState('load');
        rec('Part A', 'refs: back link → ' + dest, mp.url().endsWith(PA + dest));
        await mp.goto(BASE + path, { waitUntil: 'load' });
      }
      await mp.click('.article-nav a.back'); await mp.waitForLoadState('load'); await mp.waitForTimeout(200);
      rec('Part A', 'refs: back link returns to the Module 03 landing tab', mp.url().endsWith('index.html#musical-affinity') && await mp.locator('#panel-musical-affinity').isVisible());
      // external links: 2xx, or a registered DOI whose publisher blocks automated clients
      const bad = [], blocked = [], limited = [];
      for (const u of [...new Set(hrefs)].filter(h => /^https?:/.test(h) && !h.startsWith(BASE))) {
        let st = 'ERR'; try { st = (await fetch(u, { headers: UA, redirect: 'follow' })).status; } catch (e) {}
        if (st >= 200 && st < 300) continue;
        const m = u.match(/^https:\/\/doi\.org\/(.+)$/);
        const reg = m ? await doiRegistered(decodeURIComponent(m[1])) : null;
        if (reg) blocked.push(u.replace('https://doi.org/', '') + ' ' + st); else if (st === 429) limited.push(u + ' 429'); else bad.push(u + ' ' + st);
      }
      rec('Part A', 'refs: every external link resolves (2xx), or is a registered DOI whose publisher blocks automated clients', bad.length === 0, (bad.length ? 'BROKEN: ' + bad.join(' | ') + ' · ' : '') + 'publisher-blocked but DOI registered: ' + (blocked.join(', ') || 'none') + (limited.length ? ' · HTTP 429, not confirmed (see VERIFICATION.md): ' + limited.join(' ') : ''));
    }
  }
  rec('Part A', 'short and comprehensive articles use the same poster src and srcset', posterSrc.short && posterSrc.short === posterSrc.review, posterSrc.short);
  const pr = await fetch(BASE + 'musical-affinity/assets/module-03-part-a-poster.png');
  rec('Part A', 'Part A poster PNG served (module-03-part-a-poster.png)', pr.status === 200 && /png/.test(pr.headers.get('content-type') || ''), pr.status + ' ' + pr.headers.get('content-length') + ' bytes');
  const idx = await (await fetch(BASE + PA + '?v=' + Date.now())).text();
  rec('Part A', 'Part A index leads with the short article (canonical → summary.html)', /rel="canonical" href="[^"]*summary\.html"/.test(idx) && idx.includes('id="short-article"'));
}

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const errs = {};
  async function newPage(vp, key) {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    errs[key] = errs[key] || [];
    page.on('console', m => { if (m.type() === 'error') errs[key].push('console: ' + m.text()); });
    page.on('pageerror', e => errs[key].push('pageerror: ' + e.message));
    await page.addInitScript(AUDIO_HOOK);
    return page;
  }
  const TABS = ['diagnostics', 'entrainment', 'musical-affinity', 'therapeutics'];

  // ---------- 1. Main site ----------
  let page = await newPage({ width: 1280, height: 800 }, 'main');
  let resp = await page.goto(BASE, { waitUntil: 'load' });
  rec('Main', 'index HTTP status', resp.status() === 200, resp.status());
  const tabCount = await page.locator('.tabs [role=tab]').count();
  const tabNames = await page.locator('.tabs [role=tab]').allTextContents();
  rec('Main', 'exactly four top-level tabs', tabCount === 4 && tabNames.join('|') === 'Diagnostics|Entrainment|Musical Affinity|Therapeutics', tabNames.join(', '));
  rec('Main', 'default tab = Diagnostics', await page.locator('#tab-diagnostics').getAttribute('aria-selected') === 'true' && await page.locator('#panel-diagnostics').isVisible());
  for (const t of TABS) {
    await page.click('#tab-' + t);
    await page.waitForTimeout(150);
    const vis = await Promise.all(TABS.map(x => page.locator('#panel-' + x).isVisible()));
    const sel = await Promise.all(TABS.map(x => page.locator('#tab-' + x).getAttribute('aria-selected')));
    const ok = TABS.every((x, i) => vis[i] === (x === t) && sel[i] === String(x === t)) && page.url().endsWith('#' + t);
    rec('Main', 'click tab ' + t + ': only its panel visible, active state + URL hash', ok, page.url());
  }
  for (const t of TABS) {
    const p2 = await newPage({ width: 1280, height: 800 }, 'main');
    await p2.goto(BASE + '#' + t, { waitUntil: 'load' });
    const ok = await p2.locator('#panel-' + t).isVisible() && await p2.locator('#tab-' + t).getAttribute('aria-selected') === 'true';
    const others = await Promise.all(TABS.filter(x => x !== t).map(x => p2.locator('#panel-' + x).isVisible()));
    const sy = await p2.evaluate(() => window.scrollY);
    rec('Main', 'deep link #' + t + ' (panel shown, page at top)', ok && others.every(v => !v) && sy === 0, 'scrollY ' + sy);
    await p2.context().close();
  }
  // back/forward via hash
  await page.goBack(); await page.waitForTimeout(150);
  rec('Main', 'browser Back restores previous tab (musical-affinity)', await page.locator('#panel-musical-affinity').isVisible());
  // content checks
  await page.goto(BASE + '#diagnostics');
  rec('Main', 'Diagnostics: E.01 launch link near top', await page.locator('#panel-diagnostics .launch a[href="hearing-assessment.html"]').count() === 1);
  rec('Main', 'Diagnostics: auditory pathway SVG present', await page.locator('#panel-diagnostics svg[aria-label^="Auditory pathway"]').count() === 1);
  rec('Main', 'Entrainment: E.02 launch link near top', await page.locator('#panel-entrainment .launch a[href="dual-frequency-lab.html"]').count() === 1);
  const forth = await page.locator('#panel-therapeutics .forthcoming').count();
  rec('Main', 'Therapeutics tab: E04 published (badge "Published", no Forthcoming badge)', forth === 0 && (await page.locator('#panel-therapeutics .status.published').textContent()).trim() === 'Published' && await page.locator('#panel-therapeutics .status.published').count() === 1);
  rec('Main', 'Musical Affinity no longer a "Forthcoming" placeholder', await page.locator('#panel-musical-affinity span.forthcoming:not(.status)').count() === 0);

  // ---------- Module 03 — Musical Affinity ----------
  for (const [vpName, vp] of [['desktop', { width: 1280, height: 800 }], ['mobile', { width: 390, height: 844 }]]) {
    const mp = await newPage(vp, 'module03');
    const mr = await mp.goto(BASE + '#musical-affinity', { waitUntil: 'load' });
    await mp.locator('#ma-poster').scrollIntoViewIfNeeded();
    await mp.waitForFunction(() => { const i = document.getElementById('ma-poster'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 15000 }).catch(() => {});
    const info = await mp.evaluate(() => { const i = document.getElementById('ma-poster'); return { h2: document.querySelector('#panel-musical-affinity h2').textContent, nw: i.naturalWidth, src: i.currentSrc.split('/').pop(), alt: i.alt.length, w: Math.round(i.getBoundingClientRect().width), vw: document.documentElement.clientWidth, full: i.closest('a').getAttribute('href') }; });
    rec('Module 03', vpName + ': landing tab shows heading "Module 03 — Musical Affinity"', mr.status() === 200 && info.h2 === 'Module 03 — Musical Affinity' && await mp.locator('#panel-musical-affinity').isVisible(), info.h2);
    rec('Module 03', vpName + ': poster loads (naturalWidth > 0), responsive copy, alt text, links full-size PNG', info.nw > 0 && info.alt > 80 && info.full === 'musical-affinity/assets/module-03-overview.png' && info.w <= info.vw, JSON.stringify(info));
    if (vpName === 'desktop') {
      const abs = await mp.locator('#ma-abstract').innerText();
      const need = ['Music is a complex physical phenomenon that interacts with the human auditory system', 'Synchronization, entrainment, resonance and nonlinear dynamical interactions', 'Large-scale computational studies and controlled social experiments', 'This module integrates scientific knowledge and practical experimentation through two complementary components.'];
      rec('Module 03', 'introductory abstract present (4 paragraphs, supplied text)', need.every(t => abs.includes(t)) && await mp.locator('#ma-abstract p').count() === 4);
      const pa = await mp.locator('#ma-part-a').boundingBox(), pb = await mp.locator('#ma-part-b').boundingBox();
      rec('Module 03', 'Part A and Part B cards equally prominent (side by side, same size)', Math.abs(pa.width - pb.width) < 2 && Math.abs(pa.y - pb.y) < 2, Math.round(pa.width) + '×' + Math.round(pa.height) + ' vs ' + Math.round(pb.width) + '×' + Math.round(pb.height));
      const full = await fetch(BASE + 'musical-affinity/assets/module-03-overview.png');
      rec('Module 03', 'full-size poster PNG served', full.status === 200 && /png/.test(full.headers.get('content-type') || ''), full.status + ' ' + full.headers.get('content-type') + ' ' + full.headers.get('content-length') + ' bytes');
      rec('Module 03', 'landing cards: Part A and Part B both marked Published', await mp.locator('#ma-part-a .status.published').count() === 1 && await mp.locator('#ma-part-a .status.forthcoming').count() === 0 && await mp.locator('#ma-part-b .status.published').count() === 1 && await mp.locator('#ma-part-b .status.forthcoming').count() === 0);
      {
        const ih = await (await fetch(BASE + 'index.html?v=' + Date.now())).text();
        const L = ih.split('\n'); const i0 = L.findIndex(l => l.includes('============ MUSICAL AFFINITY ============')), i1 = L.findIndex(l => l.includes('============ THERAPEUTICS ============'));
        const block = L.slice(i0, i1 + 1).join('\n') + '\n';
        const restored = block.replace('<span class="status published">Published</span><span class="btn">Open Part A</span>', '<span class="status forthcoming">Deliverables forthcoming</span><span class="btn">Open Part A</span>').replace('<span class="status published">Published</span><span class="btn">Open Part B</span>', '<span class="status forthcoming">Deliverables forthcoming</span><span class="btn">Open Part B</span>');
        const h = require('crypto').createHash('sha256').update(restored).digest('hex');
        rec('Module 03', 'landing tab unchanged since Phase 1 apart from the Part A and Part B status badges (SHA-256 of the panel; overview poster and introduction intact)', h === '03b7259ebaddd6b771aa07e8cd85a42770d03a49729fd9c83db9f66ea960ea94' && restored !== block, h.slice(0, 16));
        const png = Buffer.from(await (await fetch(BASE + 'musical-affinity/assets/module-03-overview.png?v=' + Date.now())).arrayBuffer());
        const ph = require('crypto').createHash('sha256').update(png).digest('hex');
        rec('Module 03', 'overview poster module-03-overview.png unchanged (SHA-256)', ph === '635ce95bc16501c0756607d4d212444295951332fbc3a54cf2c581700f478e02', ph.slice(0, 16) + ' · ' + png.length + ' bytes');
      }
      for (const [label, sel, path, h2] of [['Part A', '#ma-part-a', 'musical-affinity/part-a-literature/', 'Musical Affinity: Literature Review — Short scientific article'], ['Part B', '#ma-part-b', 'musical-affinity/part-b-experiments/', 'Part B — Experimental Research']]) {
        await mp.goto(BASE + '#musical-affinity', { waitUntil: 'load' });
        const [resp2] = await Promise.all([mp.waitForNavigation({ waitUntil: 'load' }), mp.click(sel)]);
        const ok = resp2 && resp2.status() === 200 && mp.url().endsWith(path) && (await mp.locator('main h2').first().innerText()) === h2;
        const fcount = await mp.locator('.deliverables .status.forthcoming').count();
        const pcount = await mp.locator('.deliverables .status.published').count();
        if (label === 'Part B') {
          rec('Module 03', label + ' link opens (HTTP ' + (resp2 && resp2.status()) + ') the published Part B landing (no forthcoming deliverables, overview poster on top)', ok && fcount === 0 && await mp.locator('#pb-overview').count() === 1 && await mp.locator('#pb-poster').count() === 1, mp.url());
        } else {
          rec('Module 03', label + ' link opens (HTTP ' + (resp2 && resp2.status()) + ') straight into the short article, 4 deliverables marked Published', ok && fcount === 0 && pcount === 4 && await mp.locator('#short-article').count() === 1, mp.url() + ' · published ' + pcount);
        }
        const tabOn = await mp.locator('.tabs a[aria-current="page"]').innerText();
        rec('Module 03', label + ': top nav present with Musical Affinity active', tabOn === 'Musical Affinity' && await mp.locator('.tabs a').count() === 4);
        await mp.click('.sibling a.back'); await mp.waitForLoadState('load'); await mp.waitForTimeout(200);
        rec('Module 03', label + ': back link returns to the Musical Affinity tab', mp.url().endsWith('index.html#musical-affinity') && await mp.locator('#panel-musical-affinity').isVisible() && await mp.locator('#tab-musical-affinity').getAttribute('aria-selected') === 'true', mp.url());
        await mp.goto(BASE + path, { waitUntil: 'load' }); await mp.click('.crumbs a.up'); await mp.waitForLoadState('load'); await mp.waitForTimeout(200);
        rec('Module 03', label + ': breadcrumb returns to Module 03', await mp.locator('#panel-musical-affinity').isVisible());
        await mp.goto(BASE + path, { waitUntil: 'load' });
        const brokenLocal = [];
        for (const href of await mp.$$eval('main a[href], footer a[href]', as => as.map(a => a.href))) { const r3 = await fetch(href.split('#')[0], { headers: { 'user-agent': 'Mozilla/5.0' } }).catch(e => ({ status: 'ERR' })); if (!(r3.status >= 200 && r3.status < 300)) brokenLocal.push(href + ' ' + r3.status); }
        rec('Module 03', label + ': every link on the page resolves (2xx)', brokenLocal.length === 0, brokenLocal.join(' | ') || 'all 2xx');
      }
      await partA(mp);
      await partB(mp);
      await mp.goto(BASE + 'musical-affinity/part-a-literature/'); await mp.click('#pa-deliverables a.next'); await mp.waitForLoadState('load');
      rec('Module 03', 'Part A → Part B sibling link', mp.url().endsWith('musical-affinity/part-b-experiments/'));
      await mp.click('.sibling a.prev'); await mp.waitForLoadState('load');
      rec('Module 03', 'Part B → Part A sibling link', mp.url().endsWith('musical-affinity/part-a-literature/'));
      await mp.goto(BASE + 'musical-affinity/', { waitUntil: 'load' }); await mp.waitForTimeout(800);
      rec('Module 03', 'musical-affinity/ folder URL redirects to the tab', mp.url().endsWith('index.html#musical-affinity') && await mp.locator('#panel-musical-affinity').isVisible(), mp.url());
      const noE = await mp.evaluate(() => !/E\.0[3-9]/.test(document.body.innerText));
      rec('Module 03', 'no new experiment numbers or results introduced', noE && !(await mp.locator('#panel-musical-affinity').innerText()).match(/\b\d+(\.\d+)?\s?%/));
    }
    await mp.context().close();
  }
  const noExpNums = await page.evaluate(() => !/E\.0[3-9]/.test(document.body.innerText));
  rec('Main', 'no experiment numbers beyond E.02', noExpNums);
  const noScholar = await page.evaluate(() => [...document.querySelectorAll('a')].every(a => !/scholar\.google|pubmed\.ncbi\.nlm\.nih\.gov\/\?term/.test(a.href)));
  rec('Main', 'no search-discovery links (Scholar / PubMed ?term=)', noScholar);
  const foot = await page.locator('footer.foot').innerText();
  rec('Main', 'footer: related links + version', /Virtual Light Panel/.test(foot) && /Human Vitality/.test(foot) && /Bio/.test(foot) && /GitHub/.test(foot) && /Virtual Sound Laboratory · v1\.0\.0/.test(foot), foot.replace(/\s+/g, ' '));

  // visualizer
  await page.goto(BASE + '#entrainment'); await page.waitForTimeout(100);
  const d0 = await page.getAttribute('#bwave', 'd'), e0 = await page.getAttribute('#benv', 'd');
  const beat0 = await page.textContent('#beatv');
  await page.locator('#bf2').fill('418'); await page.waitForTimeout(100);
  const d1 = await page.getAttribute('#bwave', 'd'), e1 = await page.getAttribute('#benv', 'd');
  const beat1 = await page.textContent('#beatv'), lab = await page.textContent('#bf2v'), mean = await page.textContent('#meanv');
  rec('Main', 'visualizer: beat readout updates 10 → 18 Hz, mean 409 Hz', beat0 === '10' && beat1 === '18' && lab === '418 Hz' && mean === '409', beat0 + ' → ' + beat1 + ', mean ' + mean);
  rec('Main', 'visualizer: waveform + envelope paths redraw', d0 !== d1 && e0 !== e1 && d1.length > 10000, 'path length ' + d1.length);
  await page.locator('#bf1').fill('380'); await page.locator('#bf2').fill('420'); await page.waitForTimeout(80);
  rec('Main', 'visualizer: extremes 380/420 → 40 Hz', await page.textContent('#beatv') === '40');

  // responsive
  for (const [name, vp] of [['mobile 390x844', { width: 390, height: 844 }], ['tablet 768x1024', { width: 768, height: 1024 }], ['desktop 1280x800', { width: 1280, height: 800 }]]) {
    const p = await newPage(vp, 'main');
    const over = [];
    for (const t of TABS) {
      await p.goto(BASE + '#' + t, { waitUntil: 'load' }); await p.waitForTimeout(100);
      const o = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (o > 0) over.push(t + ':' + o);
    }
    for (const f of ['hearing-assessment.html', 'dual-frequency-lab.html', 'musical-affinity/part-a-literature/', 'musical-affinity/part-a-literature/summary.html', 'musical-affinity/part-a-literature/literature-review.html', 'musical-affinity/part-a-literature/references.html', 'musical-affinity/part-b-experiments/', ...PB_PAGES.map(p => PB + p[0])]) {
      await p.goto(BASE + f, { waitUntil: 'load' }); await p.waitForTimeout(100);
      const o = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (o > 0) over.push(f + ':' + o);
    }
    rec('Responsive', name + ': no horizontal overflow (4 tabs + E.01 + E.02 + Module 03 Part A short/comprehensive/references + Part B landing + 6 Part B publications)', over.length === 0, over.join(' ') || '0 px');
    if (SHOTS) { await p.goto(BASE + '#musical-affinity', { waitUntil: 'load' }); await p.evaluate(() => document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; })); await p.waitForTimeout(1500); await p.screenshot({ path: '/workspace/vsl-musical-affinity-' + name.split(' ')[0] + '.png', fullPage: true }); }
    if (SHOTS && name.startsWith('mobile')) {
      const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const p2 = await ctx2.newPage();
      for (const [f, out] of [['summary.html', '/workspace/vsl-part-b-summary-mobile.png'], ['experiment-001.html', '/workspace/vsl-part-b-exp001-mobile.png'], ['', '/workspace/vsl-part-b-landing-mobile.png']]) { await p2.goto(BASE + PB + f, { waitUntil: 'load' }); await p2.evaluate(() => document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; })); await p2.waitForTimeout(1000); await p2.screenshot({ path: out }); }
      await ctx2.close();
    }
    if (SHOTS && !name.startsWith('tablet')) {
      const tag = name.split(' ')[0];
      for (const [k, f] of [['short', 'summary.html'], ['review', 'literature-review.html'], ['refs', 'references.html']]) { await p.goto(BASE + PA + f, { waitUntil: 'load' }); await p.waitForTimeout(800); await p.screenshot({ path: '/workspace/vsl-part-a-' + k + '-' + tag + '.png', fullPage: true }); }
      await p.goto(BASE + PA + 'literature-review.html', { waitUntil: 'load' }); await p.locator('.eq').nth(1).scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, -260)); await p.waitForTimeout(300); await p.screenshot({ path: '/workspace/vsl-part-a-review-equations-' + tag + '.png' });
    }
    if (SHOTS && name.startsWith('mobile')) { await p.goto(BASE + '#diagnostics', { waitUntil: 'load' }); await p.waitForTimeout(300); await p.screenshot({ path: '/workspace/vsl-mobile.png' }); }
    if (SHOTS && name.startsWith('desktop')) { await p.goto(BASE + '#diagnostics', { waitUntil: 'load' }); await p.waitForTimeout(300); await p.screenshot({ path: '/workspace/vsl-desktop.png' }); }
    await p.context().close();
  }

  // return navigation
  const pr = await newPage({ width: 1280, height: 800 }, 'main');
  await pr.goto(BASE + 'hearing-assessment.html'); await pr.click('.vsl-return a'); await pr.waitForLoadState('load'); await pr.waitForTimeout(150);
  rec('Return nav', 'E.01 → index.html#diagnostics', pr.url().endsWith('index.html#diagnostics') && await pr.locator('#panel-diagnostics').isVisible() && await pr.locator('#tab-diagnostics').getAttribute('aria-selected') === 'true', pr.url());
  await pr.goto(BASE + 'dual-frequency-lab.html'); await pr.click('.vsl-return a'); await pr.waitForLoadState('load'); await pr.waitForTimeout(150);
  rec('Return nav', 'E.02 → index.html#entrainment', pr.url().endsWith('index.html#entrainment') && await pr.locator('#panel-entrainment').isVisible() && await pr.locator('#tab-entrainment').getAttribute('aria-selected') === 'true', pr.url());
  await pr.goto(BASE); await pr.click('#tab-diagnostics'); await pr.click('#panel-diagnostics .launch a'); await pr.waitForLoadState('load');
  rec('Return nav', 'Diagnostics → E.01 link opens v1.2', /hearing-assessment\.html$/.test(pr.url()) && /v1\.2/.test(await pr.locator('footer').innerText()));
  await pr.goto(BASE + '#entrainment'); await pr.click('#panel-entrainment .launch a'); await pr.waitForLoadState('load');
  rec('Return nav', 'Entrainment → E.02 link opens v0.2', /dual-frequency-lab\.html$/.test(pr.url()) && /v0\.2/.test(await pr.locator('h1').innerText()));
  await pr.context().close();

  // links
  const links = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="http"]')].map(a => a.href))]);
  const linkRes = [];
  for (const u of links) {
    let st = 'ERR', fin = '';
    try {
      const r = await fetch(u, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Mobile Safari/537.36', accept: 'text/html,*/*' } });
      st = r.status; fin = r.url;
    } catch (e) { st = 'ERR ' + e.message; }
    linkRes.push({ u, st, fin });
  }
  // Retry non-2xx with a real Chromium navigation (some publishers refuse non-browser clients)
  const lp = await newPage({ width: 1280, height: 800 }, 'linkcheck');
  for (const l of linkRes) {
    if (typeof l.st === 'number' && l.st >= 200 && l.st < 300) continue;
    try { const r = await lp.goto(l.u, { waitUntil: 'domcontentloaded', timeout: 30000 }); l.st2 = r ? r.status() : 'no response'; l.fin2 = lp.url(); } catch (e) { l.st2 = 'ERR ' + e.message.split('\n')[0]; }
  }
  await lp.context().close();
  delete errs.linkcheck;
  for (const l of linkRes) rec('Links', l.u, (l.st >= 200 && l.st < 300) || (l.st2 >= 200 && l.st2 < 300), 'fetch ' + l.st + (l.fin && l.fin !== l.u ? ' → ' + l.fin : '') + (l.st2 !== undefined ? ' · Chromium ' + l.st2 + (l.fin2 && l.fin2 !== l.u ? ' → ' + l.fin2 : '') : ''));

  // ---------- 2. E.01 ----------
  const p1 = await newPage({ width: 390, height: 844 }, 'e01');
  resp = await p1.goto(BASE + 'hearing-assessment.html', { waitUntil: 'load' });
  rec('E.01', 'HTTP status', resp.status() === 200, resp.status());
  rec('E.01', 'default volume 25%', await p1.inputValue('#volume') === '25');
  await p1.click('#reference'); await p1.waitForTimeout(1500);
  const refTxt = await p1.textContent('#reference');
  const st1 = await p1.evaluate(() => ({ targets: window.__audio.targets.slice(), osc: window.__audio.connects.some(c => c.src === 'OscillatorNode'), state: null }));
  let ref1k = null; for (let k = 0; k < 20; k++) { ref1k = await p1.evaluate(() => window.__peaks(undefined, [1000, 500, 2000])); if (ref1k && ref1k.L.peak > 0.04 && ref1k.L[1000] > -60) break; await p1.waitForTimeout(250); }
  rec('E.01', 'reference tone plays (button → "Stop Reference Tone", gain target 0.05)', refTxt === 'Stop Reference Tone' && st1.targets.includes(0.05), refTxt + ' · targets ' + st1.targets.join(','));
  rec('E.01', 'reference tone spectrum peaks at 1,000 Hz', ref1k && ref1k.L[1000] > ref1k.L[500] + 30 && ref1k.L[1000] > ref1k.L[2000] + 30, ref1k ? JSON.stringify({ L1000: ref1k.L[1000].toFixed(1), L500: ref1k.L[500].toFixed(1), peak: ref1k.L.peak.toFixed(3) }) : 'no tap');
  await p1.click('#reference'); await p1.waitForTimeout(150);
  rec('E.01', 'reference tone stops', await p1.textContent('#reference') === 'Play 1,000 Hz Reference Tone');
  rec('E.01', 'method default quick, calibration panel hidden', await p1.isChecked('input[value=quick]') && await p1.locator('#cal').isHidden());
  await p1.check('input[value=cal]');
  rec('E.01', 'method cal shows calibration panel', await p1.locator('#cal').isVisible());
  await p1.check('input[value=quick]');
  rec('E.01', 'method quick hides calibration panel', await p1.locator('#cal').isHidden());
  const setSlider = async v => { await p1.evaluate(v => { const s = document.getElementById('frequency'); s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); }, v); };
  const plan = [[300, 2500], [350, 2550], [250, 2450], [400, 2600]];
  let hiddenBefore = true, gainOK = true;
  for (let i = 0; i < 4; i++) {
    await p1.click('#start'); await p1.waitForTimeout(250);
    const g = await p1.evaluate(() => { const gs = window.__audio.gains.filter(x => !x.__tap); return gs[gs.length - 1].gain.value; });
    if (Math.abs(g - 0.05) > 1e-6) gainOK = false;
    await setSlider(plan[i][0]); await p1.click('#heard');
    await setSlider(plan[i][1]); await p1.click('#lost'); await p1.waitForTimeout(100);
    if (i < 3 && !(await p1.locator('#report').isHidden())) hiddenBefore = false;
  }
  rec('E.01', 'test gain at default 25% = 0.05 on every trial', gainOK);
  rec('E.01', 'results hidden until 4th trial completes', hiddenBefore);
  rec('E.01', 'results visible after 4th trial', await p1.locator('#report').isVisible());
  const hz = v => Math.round(20 * 1000 ** (v / 3000));
  const expL = Math.round(plan.reduce((a, p) => a + hz(p[0]), 0) / 4), expU = Math.round(plan.reduce((a, p) => a + hz(p[1]), 0) / 4);
  const lo = await p1.textContent('#lower'), up = await p1.textContent('#upper');
  rec('E.01', 'averaged lower/upper match the 4 trials', lo === expL.toLocaleString('en-US') + ' Hz' && up === expU.toLocaleString('en-US') + ' Hz', lo + ' / ' + up + ' (expected ' + expL + ' / ' + expU + ')');
  rec('E.01', '4 trial rows listed', (await p1.locator('#rows p').count()) === 4);
  rec('E.01', 'empty age → only measured range bar', (await p1.locator('#comparison .comparisonRow').count()) === 1 && (await p1.textContent('#ageLabel')) === 'Your measured hearing range');
  await p1.fill('#age', '45'); await p1.waitForTimeout(100);
  rec('E.01', 'valid age 45 → age reference + measured bars, interpretation', (await p1.locator('#comparison .comparisonRow').count()) === 2 && /Age 45/.test(await p1.textContent('#ageLabel')) && /reference/.test(await p1.textContent('#interpretation')), await p1.textContent('#ageLabel'));
  await p1.fill('#age', ''); await p1.waitForTimeout(100);
  rec('E.01', 'clearing age returns to measured-only', (await p1.locator('#comparison .comparisonRow').count()) === 1);
  await p1.click('#stop'); await p1.waitForTimeout(100);
  rec('E.01', 'Stop/Cancel resets (report hidden, start = "Start Test 1 of 4")', await p1.locator('#report').isHidden() && await p1.textContent('#start') === 'Start Test 1 of 4' && await p1.textContent('#lower') === '—');
  // cancel mid-trial
  await p1.click('#start'); await p1.waitForTimeout(200); await setSlider(500);
  const midHeard = await p1.isEnabled('#heard');
  await p1.click('#stop'); await p1.waitForTimeout(100);
  rec('E.01', 'cancel mid-trial stops tone and resets controls', midHeard && await p1.isDisabled('#heard') && await p1.isDisabled('#frequency') && await p1.textContent('#start') === 'Start Test 1 of 4');
  rec('E.01', 'return bar present at top', await p1.evaluate(() => document.body.firstElementChild.tagName === 'STYLE' && document.querySelector('nav.vsl-return a').getAttribute('href') === 'index.html#diagnostics'));
  await p1.context().close();

  // ---------- 3. E.02 ----------
  const p5 = await newPage({ width: 1280, height: 900 }, 'e02');
  resp = await p5.goto(BASE + 'dual-frequency-lab.html', { waitUntil: 'load' });
  rec('E.02', 'HTTP status', resp.status() === 200, resp.status());
  // --- E.02 v0.2: three modes ---
  const modeState = () => p5.evaluate(() => ({ s: !document.getElementById('singleMode').hidden, d: !document.getElementById('dualMode').hidden, p: !document.getElementById('pulseMode').hidden, prim: ['singleTab', 'dualTab', 'pulseTab'].filter(id => document.getElementById(id).classList.contains('primary')).join(',') }));
  const silentAll = () => p5.evaluate(() => { let m = 0; for (const t of window.__audio.taps) for (const an of [t.L, t.R]) { const d = new Float32Array(an.fftSize); an.getFloatTimeDomainData(d); for (let i = d.length - 4800; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); } return m; });
  const waitPeak = async (freqs, ok, tries = 24) => { let pk = null; for (let k = 0; k < tries; k++) { pk = await p5.evaluate(f => window.__peaks(undefined, f), freqs); if (pk && ok(pk)) break; await p5.waitForTimeout(250); } return pk; };
  rec('E.02', 'title is E.02 — Acoustic Frequency and Entrainment Laboratory v0.2', /Acoustic Frequency and Entrainment Laboratory v0\.2/.test(await p5.locator('h1').innerText()));
  const tabsTxt = await p5.$$eval('#singleTab, #dualTab, #pulseTab', b => b.map(x => x.textContent));
  let ms = await modeState();
  rec('E.02 modes', 'three mode buttons; Single frequency shown by default', tabsTxt.join('|') === '1 · Single frequency|2 · Dual frequency|3 · Pulsed tone' && ms.s && !ms.d && !ms.p && ms.prim === 'singleTab', tabsTxt.join(', ') + ' · ' + JSON.stringify(ms));
  // ---- Single frequency ----
  rec('E.02 single', 'defaults: 440 Hz, sine, volume 10%', await p5.textContent('#display') === '440 Hz' && await p5.inputValue('#shape') === 'sine' && await p5.inputValue('#vol') === '10' && await p5.textContent('#voltext') === '10%');
  const shapes = await p5.$$eval('#shape option', o => o.map(x => x.textContent));
  rec('E.02 single', 'waveform selector: sine, triangle, square, sawtooth', shapes.join(',') === 'sine,triangle,square,sawtooth', shapes.join(','));
  await p5.fill('#freq', '1000'); await p5.dispatchEvent('#freq', 'change');
  const d1000 = await p5.textContent('#display'), sl1000 = +(await p5.inputValue('#slider'));
  await p5.click('button[data-d="10"]'); const dPlus = await p5.textContent('#display');
  await p5.click('button[data-d="-1"]'); const dMinus = await p5.textContent('#display');
  rec('E.02 single', 'exact-frequency input, log slider sync, ±10/±1 buttons', d1000 === '1000 Hz' && Math.abs(sl1000 - 5663) <= 1 && dPlus === '1010 Hz' && dMinus === '1009 Hz', d1000 + ', slider ' + sl1000 + ', +10 → ' + dPlus + ', −1 → ' + dMinus);
  await p5.evaluate(() => { const s = document.getElementById('slider'); s.value = 10000 * Math.log(50) / Math.log(1000); s.dispatchEvent(new Event('input', { bubbles: true })); });
  const dSl = await p5.textContent('#display');
  rec('E.02 single', 'log slider sets frequency (slider at 1000 Hz position, integer slider step)', Math.abs(parseFloat(dSl) - 1000) <= 1, dSl);
  const wavePix = () => p5.evaluate(() => { const c = document.getElementById('wave'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
  const pixStopped = await wavePix();
  await p5.evaluate(() => { window.__audio.targets = []; });
  await p5.click('#play');
  const spk = await waitPeak([1000, 700, 3000], pk => pk.L.peak > 0.045 && pk.L[1000] > -60);
  const sTargets = await p5.evaluate(() => window.__audio.targets.slice());
  rec('E.02 single', 'Play / hold tone: status, default gain 0.05 (10% × 0.5)', await p5.textContent('#status') === 'Holding tone' && sTargets.includes(0.05), 'targets ' + sTargets.join(','));
  rec('E.02 single', 'output spectrum peaks at 1,000 Hz; peak level ≈ 0.05', spk && spk.L[1000] > spk.L[700] + 30 && spk.L.peak <= 0.0505 && spk.R[1000] > -60, spk && JSON.stringify({ L1000: spk.L[1000].toFixed(1), L700: spk.L[700].toFixed(1), R1000: spk.R[1000].toFixed(1), peak: spk.L.peak.toFixed(4) }));
  await p5.waitForTimeout(300);
  const pixPlaying = await wavePix();
  rec('E.02 single', 'live waveform canvas draws the audio signal while playing', pixPlaying > pixStopped * 2 && pixPlaying > 2000, 'drawn pixels stopped ' + pixStopped + ' → playing ' + pixPlaying);
  await p5.selectOption('#shape', 'square');
  const sq = await waitPeak([1000, 3000, 2000], pk => pk.L[3000] > -70);
  rec('E.02 single', 'waveform selector changes the live tone (square → odd harmonic at 3 kHz)', sq && sq.L[3000] > sq.L[2000] + 20, sq && JSON.stringify({ L3000: sq.L[3000].toFixed(1), L2000: sq.L[2000].toFixed(1) }));
  await p5.locator('#vol').fill('100');
  const sMax = await waitPeak([1000], pk => pk.L.peak > 0.3);
  const sMaxT = await p5.evaluate(() => Math.max(...window.__audio.targets));
  rec('E.02 single', 'volume 100% → gain 0.5 max; square-wave peak stays below 1.0 (no clipping)', sMaxT === 0.5 && sMax.L.peak < 1, 'max target ' + sMaxT + ', square peak ' + sMax.L.peak.toFixed(4));
  await p5.selectOption('#shape', 'sine');
  const sinMax = await waitPeak([1000], pk => pk.L.peak > 0.45 && pk.L.peak < 0.52);
  rec('E.02 single', 'sine at volume 100% peaks at ≈ 0.5', sinMax.L.peak <= 0.5 + 1e-3 && sinMax.L.peak > 0.45, sinMax.L.peak.toFixed(4));
  await p5.locator('#vol').fill('10');
  await p5.click('#stop'); await p5.waitForTimeout(600);
  rec('E.02 single', 'Stop → status Stopped, output silent', await p5.textContent('#status') === 'Stopped' && await silentAll() < 1e-3, 'max ' + (await silentAll()).toExponential(2));
  // sweeps
  const readF = () => p5.evaluate(() => parseFloat(document.getElementById('display').textContent));
  await p5.fill('#lo', '200'); await p5.fill('#hi', '2000'); await p5.fill('#dur', '2'); await p5.selectOption('#scale', 'log');
  await p5.click('#sweep'); const t0 = Date.now(); await p5.waitForTimeout(150);
  const swStatus = await p5.textContent('#status'); const fs = [];
  for (let k = 0; k < 6; k++) { fs.push(await readF()); await p5.waitForTimeout(250); }
  await p5.waitForTimeout(Math.max(0, 2600 - (Date.now() - t0)));
  const swEnd = await p5.textContent('#status'), fEnd = await readF();
  const mono2 = fs.every((f, i) => i === 0 || f >= fs[i - 1]);
  rec('E.02 sweep', 'log sweep 200 → 2000 Hz in 2 s: rises monotonically, ends holding 2000 Hz', swStatus === 'Sweeping' && mono2 && fs[0] >= 200 && fs[fs.length - 1] < 2000 && /Sweep complete/.test(swEnd) && fEnd === 2000, 'samples ' + fs.join(', ') + ' · end: ' + swEnd + ' ' + fEnd);
  // log midpoint vs linear midpoint
  await p5.click('#stop');
  const midAt = async scale => { await p5.selectOption('#scale', scale); await p5.fill('#dur', '4'); await p5.click('#sweep'); await p5.waitForTimeout(2000); const f = await readF(); await p5.click('#stop'); return f; };
  const fLog = await midAt('log'), fLin = await midAt('linear');
  rec('E.02 sweep', 'mid-sweep frequency: log ≈ 632 Hz (geometric) vs linear ≈ 1100 Hz', fLog > 450 && fLog < 850 && fLin > 900 && fLin < 1300, 'log ' + fLog + ' Hz, linear ' + fLin + ' Hz at ~2 s of 4 s');
  await p5.selectOption('#scale', 'log'); await p5.fill('#dur', '4');
  await p5.click('#sweep'); await p5.waitForTimeout(1000); await p5.click('#hold');
  const h1 = await readF(); await p5.waitForTimeout(700); const h2 = await readF();
  rec('E.02 sweep', 'Hold current frequency freezes the sweep and keeps the tone playing', h1 === h2 && await p5.textContent('#status') === 'Holding tone' && h1 > 200 && h1 < 2000, h1 + ' → ' + h2 + ' Hz, ' + await p5.textContent('#status'));
  await p5.click('#stop'); await p5.waitForTimeout(150);
  await p5.check('#loop'); await p5.fill('#dur', '1'); await p5.click('#sweep'); await p5.waitForTimeout(1600);
  rec('E.02 sweep', 'Repeat sweep loops past its duration', await p5.textContent('#status') === 'Sweeping');
  await p5.click('#stop'); await p5.uncheck('#loop'); await p5.waitForTimeout(150);
  rec('E.02 sweep', 'Stop during sweep → Stopped', await p5.textContent('#status') === 'Stopped');
  await p5.fill('#lo', '5'); await p5.click('#sweep');
  rec('E.02 sweep', 'invalid sweep settings rejected (start 5 Hz)', await p5.textContent('#status') === 'Invalid sweep settings');
  await p5.fill('#lo', '20');
  // ---- mode switching stops audio ----
  await p5.click('#play'); await waitPeak([1000], pk => pk.L.peak > 0.04);
  await p5.click('#dualTab'); await p5.waitForTimeout(700);
  ms = await modeState(); const sil1 = await silentAll();
  rec('E.02 modes', 'Single → Dual while playing: single tone stops, only Dual panel shown', ms.d && !ms.s && !ms.p && ms.prim === 'dualTab' && await p5.textContent('#status') === 'Stopped' && sil1 < 1e-3, JSON.stringify(ms) + ' · residual ' + sil1.toExponential(2));
  await p5.click('#dualPlay'); await p5.waitForTimeout(800);
  await p5.click('#pulseTab'); await p5.waitForTimeout(600);
  ms = await modeState(); const sil2 = await silentAll();
  rec('E.02 modes', 'Dual → Pulsed while playing: dual sound stops, only Pulsed panel shown', ms.p && !ms.s && !ms.d && ms.prim === 'pulseTab' && await p5.textContent('#dualStatus') === 'Stopped' && sil2 < 1e-3, JSON.stringify(ms) + ' · residual ' + sil2.toExponential(2));
  await p5.click('#pulsePlay'); await p5.waitForTimeout(800);
  await p5.click('#singleTab'); await p5.waitForTimeout(600);
  ms = await modeState(); const sil3 = await silentAll();
  rec('E.02 modes', 'Pulsed → Single while playing: pulsed sound stops, only Single panel shown', ms.s && !ms.d && !ms.p && await p5.textContent('#pulseStatus') === 'Stopped' && sil3 < 1e-3, JSON.stringify(ms) + ' · residual ' + sil3.toExponential(2));
  await p5.click('#pulseTab'); await p5.click('#pulsePlay'); await p5.waitForTimeout(800); await p5.click('#dualTab'); await p5.waitForTimeout(600);
  const sil4 = await silentAll();
  rec('E.02 modes', 'Pulsed → Dual while playing: pulsed sound stops', await p5.textContent('#pulseStatus') === 'Stopped' && sil4 < 1e-3, 'residual ' + sil4.toExponential(2));
  // ---- Dual frequency ----
  await p5.click('#dualTab');
  rec('E.02', 'default playback volume 10%', await p5.inputValue('#dv') === '10');
  const m0 = await p5.textContent('#metrics');
  rec('E.02', 'beat & mean for 400/410', /(difference|beat frequency): 10\.00 Hz/i.test(m0) && /Mean frequency: 405\.00 Hz/.test(m0), m0);
  await p5.fill('#fa', '440'); await p5.dispatchEvent('#fa', 'change'); await p5.fill('#fb', '446.5'); await p5.dispatchEvent('#fb', 'change');
  const m1 = await p5.textContent('#metrics');
  rec('E.02', 'independent Frequency 1/2 → beat 6.50, mean 443.25', /6\.50 Hz/.test(m1) && /443\.25 Hz/.test(m1), m1);
  const sa = await p5.inputValue('#sa'), sb = await p5.inputValue('#sb');
  rec('E.02', 'log sliders follow number inputs independently', sa !== sb, sa + ' / ' + sb);
  await p5.locator('#aa').fill('60'); await p5.locator('#ab').fill('30');
  rec('E.02', 'Amplitude 1/2 independent labels', await p5.textContent('#aaText') === '60%' && await p5.textContent('#abText') === '30%');
  await p5.locator('#phase').fill('90');
  rec('E.02', 'relative phase label', await p5.textContent('#phaseText') === '90°');
  const canvSnap = () => p5.evaluate(() => ['wa', 'wb', 'ws'].map(id => document.getElementById(id).toDataURL().length + ':' + document.getElementById(id).toDataURL().slice(-40)));
  const cv1 = await canvSnap();
  const nonBlank = await p5.evaluate(() => ['wa', 'wb', 'ws'].every(id => { const c = document.getElementById(id), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n > 1000; }));
  rec('E.02', 'canvas waveform plots render (3 canvases non-blank)', nonBlank);
  await p5.click('#match');
  rec('E.02', 'preset Match frequencies → beat 0', /(difference|beat frequency): 0\.00 Hz/i.test(await p5.textContent('#metrics')) && await p5.inputValue('#fb') === await p5.inputValue('#fa'));
  await p5.click('#cancel');
  rec('E.02', 'preset Opposite phase → equal freq, amps 100%, phase 180°', await p5.textContent('#phaseText') === '180°' && await p5.inputValue('#aa') === '100' && await p5.inputValue('#ab') === '100' && /0\.00 Hz/.test(await p5.textContent('#metrics')));
  const cv2 = await canvSnap();
  rec('E.02', 'canvas plots redraw on control change', JSON.stringify(cv1) !== JSON.stringify(cv2));
  await p5.click('#beat');
  rec('E.02', 'preset 400 + 410 Hz', await p5.inputValue('#fa') === '400' && await p5.inputValue('#fb') === '410' && await p5.textContent('#phaseText') === '0°' && /10\.00 Hz/.test(await p5.textContent('#metrics')));
  await p5.locator('#aa').fill('100'); await p5.locator('#ab').fill('100');
  // monaural playback
  await p5.selectOption('#routing', 'mono');
  await p5.evaluate(() => { window.__audio.connects = []; window.__audio.targets = []; });
  await p5.click('#dualPlay'); await p5.waitForTimeout(1500);
  const mono = await p5.evaluate(() => ({ status: document.getElementById('dualStatus').textContent, c: window.__audio.connects.map(c => c.src + '>' + c.dst + (c.dst === 'ChannelMergerNode' ? '[' + c.inp + ']' : '')), targets: window.__audio.targets.slice(), tones: window.__audio.gains.filter(x => !x.__tap).slice(-3).map(g => g.gain.value), peaks: window.__peaks(undefined, [400, 410, 300]) }));
  rec('E.02', 'Monaural: plays, no merger, both tones → master → destination', mono.status === 'Playing: combined sound' && !mono.c.some(x => /Merger/.test(x)) && mono.c.filter(x => x === 'GainNode>GainNode').length === 2, mono.status + ' · ' + [...new Set(mono.c)].join(', '));
  rec('E.02', 'default master gain target 0.05; per-tone gain = amp/2 = 0.5 (sum ≤ 1)', mono.targets.includes(0.05) && mono.tones.slice(1).every(v => Math.abs(v - 0.5) < 1e-6), 'targets ' + mono.targets.join(',') + ' · tone gains ' + mono.tones.slice(1).join(','));
  const mp = mono.peaks;
  rec('E.02', 'Monaural signal (as up-mixed to stereo output): both 400 & 410 Hz in L and R; output peak ≤ 0.05', mp && mp.L[400] > mp.L[300] + 30 && mp.L[410] > mp.L[300] + 30 && mp.R[400] > mp.R[300] + 30 && mp.R[410] > mp.R[300] + 30 && mp.L.peak <= 0.0505, mp && JSON.stringify({ L400: mp.L[400].toFixed(1), L410: mp.L[410].toFixed(1), R400: mp.R[400].toFixed(1), R410: mp.R[410].toFixed(1), floor300: mp.L[300].toFixed(1), peakL: mp.L.peak.toFixed(4) }));
  // volume to 100% → master 0.5 max
  await p5.locator('#dv').fill('100'); await p5.waitForTimeout(400);
  const maxT = await p5.evaluate(() => Math.max(...window.__audio.targets));
  const pk100 = await p5.evaluate(() => window.__peaks(undefined, [400]));
  rec('E.02', 'volume 100% → master gain 0.5 (max); output peak ≤ 0.5, no clipping', maxT === 0.5 && pk100.L.peak <= 0.5 + 1e-3 && pk100.R.peak <= 0.5 + 1e-3, 'max target ' + maxT + ', peak ' + pk100.L.peak.toFixed(4));
  await p5.locator('#dv').fill('10');
  await p5.click('#dualStop'); await p5.waitForTimeout(200);
  rec('E.02', 'Stop button stops playback', await p5.textContent('#dualStatus') === 'Stopped');
  // binaural
  await p5.selectOption('#routing', 'stereo');
  rec('E.02', 'Binaural mode info text', /left ear/.test(await p5.textContent('#routeInfo')));
  await p5.evaluate(() => { window.__audio.connects = []; window.__audio.mergers = 0; });
  await p5.click('#dualPlay'); await p5.waitForTimeout(1500);
  const bin = await p5.evaluate(() => ({ status: document.getElementById('dualStatus').textContent, mergers: window.__audio.mergers, c: window.__audio.connects.filter(c => c.dst === 'ChannelMergerNode').map(c => c.src + '>merger[in ' + c.inp + ']'), m2: window.__audio.connects.some(c => c.src === 'ChannelMergerNode' && c.dst === 'GainNode'), peaks: window.__peaks(undefined, [400, 410, 300]) }));
  rec('E.02', 'Binaural: ChannelMergerNode(2) routing — tone 1 → input 0 (L), tone 2 → input 1 (R), merger → master', bin.status === 'Playing: left / right separately' && bin.mergers === 1 && bin.c.join(',') === 'GainNode>merger[in 0],GainNode>merger[in 1]' && bin.m2, bin.c.join(', '));
  const bp = bin.peaks;
  rec('E.02', 'Binaural signal: L = 400 Hz only, R = 410 Hz only (≥ 30 dB separation)', bp && bp.L[400] - bp.L[410] > 30 && bp.R[410] - bp.R[400] > 30, bp && JSON.stringify({ L400: bp.L[400].toFixed(1), L410: bp.L[410].toFixed(1), R400: bp.R[400].toFixed(1), R410: bp.R[410].toFixed(1) }));
  await p5.click('#dualStop'); await p5.waitForTimeout(150);
  // duration selector: use a short duration by adding temporary option? Verify options and timer with 30 s
  const opts = await p5.$$eval('#duration option', o => o.map(x => x.value + ':' + x.textContent));
  rec('E.02', 'duration selector options', opts.join('|') === '30:30 seconds|60:1 minute|120:2 minutes|0:Until stopped', opts.join(', '));
  await p5.selectOption('#duration', '30');
  await p5.click('#dualPlay'); await p5.waitForTimeout(500);
  const playingNow = await p5.textContent('#dualStatus');
  await p5.waitForTimeout(30200);
  rec('E.02', '30-second duration auto-stops', /Playing/.test(playingNow) && await p5.textContent('#dualStatus') === 'Stopped', playingNow + ' → ' + await p5.textContent('#dualStatus'));
  await p5.selectOption('#duration', '0'); await p5.click('#dualPlay'); await p5.waitForTimeout(400);
  await p5.selectOption('#duration', '60'); await p5.waitForTimeout(150);
  rec('E.02', 'changing duration while playing stops sound', await p5.textContent('#dualStatus') === 'Stopped');
  // ---- Pulsed tone (isochronic) ----
  await p5.click('#pulseTab');
  rec('E.02 pulsed', 'defaults: carrier 400 Hz, pulse rate 5 Hz, volume 10%', await p5.inputValue('#carrier') === '400' && await p5.inputValue('#rate') === '5' && await p5.inputValue('#pv') === '10' && await p5.textContent('#pvText') === '10%');
  const presetTxt = await p5.$$eval('#presets button', b => b.map(x => x.textContent));
  const presetRates = [];
  for (let i = 0; i < presetTxt.length; i++) { await p5.click('#presets button >> nth=' + i); presetRates.push(await p5.inputValue('#rate')); }
  rec('E.02 pulsed', 'presets Delta 2, Theta 5, Alpha 10, Beta 20, Gamma 40 Hz set the pulse rate', presetTxt.join('|') === 'Delta 2 Hz|Theta 5 Hz|Alpha 10 Hz|Beta 20 Hz|Gamma 40 Hz' && presetRates.join(',') === '2,5,10,20,40', presetTxt.join(', ') + ' → ' + presetRates.join(','));
  const pdOpts = await p5.$$eval('#pd option', o => o.map(x => x.value + ':' + x.textContent));
  rec('E.02 pulsed', 'duration selector options', pdOpts.join('|') === '30:30 seconds|60:1 minute|120:2 minutes|0:Until stopped', pdOpts.join(', '));
  const envRate = () => p5.evaluate(() => {
    const tap = window.__audio.taps[window.__audio.taps.length - 1], an = tap.L, d = new Float32Array(an.fftSize); an.getFloatTimeDomainData(d);
    const blk = Math.round(tap.sr / 1000), env = []; for (let i = 0; i + blk <= d.length; i += blk) { let m = 0; for (let j = i; j < i + blk; j++) m = Math.max(m, Math.abs(d[j])); env.push(m); }
    const mx = Math.max(...env), on = env.map(v => v > mx / 2); const rises = []; for (let i = 1; i < on.length; i++) if (on[i] && !on[i - 1]) rises.push(i);
    const iv = rises.slice(1).map((r, i) => r - rises[i]); const per = iv.length ? iv.reduce((a, b) => a + b, 0) / iv.length : NaN;
    return { peak: mx, rate: 1000 / per, duty: on.filter(Boolean).length / on.length, rises: rises.length };
  });
  const pulseCase = async (carrier, rate) => {
    await p5.fill('#carrier', String(carrier)); await p5.dispatchEvent('#carrier', 'change'); await p5.fill('#rate', String(rate)); await p5.dispatchEvent('#rate', 'change');
    await p5.evaluate(() => { window.__audio.connects = []; });
    await p5.click('#pulsePlay');
    const pk = await waitPeak([carrier, carrier * 1.5], x => x.L.peak > 0.04, 30); await p5.waitForTimeout(800);
    const e = await envRate(); const g = await p5.evaluate(() => window.__audio.gains.filter(x => !x.__tap).slice(-1)[0].gain.value);
    return { pk, e, g, status: await p5.textContent('#pulseStatus') };
  };
  const pc1 = await pulseCase(400, 10);
  rec('E.02 pulsed', 'Alpha 10 Hz on 400 Hz carrier: plays, master gain 0.05 (10%/200)', pc1.status === 'Playing' && Math.abs(pc1.g - 0.05) < 1e-9, 'status ' + pc1.status + ', master ' + pc1.g);
  rec('E.02 pulsed', 'carrier frequency in output = 400 Hz', pc1.pk && pc1.pk.L[400] > pc1.pk.L[600] + 20, pc1.pk && JSON.stringify({ L400: pc1.pk.L[400].toFixed(1), L600: pc1.pk.L[600].toFixed(1) }));
  rec('E.02 pulsed', 'measured pulse rate ≈ 10 Hz, ~50% duty, peak ≤ 0.05', Math.abs(pc1.e.rate - 10) < 0.6 && pc1.e.duty > 0.4 && pc1.e.duty < 0.6 && pc1.e.peak <= 0.0505, 'rate ' + pc1.e.rate.toFixed(2) + ' Hz, duty ' + pc1.e.duty.toFixed(2) + ', peak ' + pc1.e.peak.toFixed(4));
  await p5.click('#pulseStop'); await p5.waitForTimeout(300);
  rec('E.02 pulsed', 'Stop → Stopped, silent', await p5.textContent('#pulseStatus') === 'Stopped' && await silentAll() < 1e-3);
  const pc2 = await pulseCase(1000, 5);
  rec('E.02 pulsed', 'Theta 5 Hz on 1,000 Hz carrier: measured rate ≈ 5 Hz, carrier 1,000 Hz', Math.abs(pc2.e.rate - 5) < 0.4 && pc2.pk.L[1000] > pc2.pk.L[1500] + 20, 'rate ' + pc2.e.rate.toFixed(2) + ' Hz, L1000 ' + pc2.pk.L[1000].toFixed(1));
  await p5.locator('#pv').fill('100'); await p5.waitForTimeout(600);
  const pMax = await envRate();
  rec('E.02 pulsed', 'volume 100% → peak ≤ 0.5 (no clipping)', pMax.peak <= 0.5 + 1e-3 && pMax.peak > 0.4, 'peak ' + pMax.peak.toFixed(4));
  await p5.locator('#pv').fill('10');
  await p5.fill('#carrier', '450'); await p5.dispatchEvent('#carrier', 'change'); await p5.waitForTimeout(150);
  rec('E.02 pulsed', 'changing carrier while playing stops sound', await p5.textContent('#pulseStatus') === 'Stopped');
  await p5.click('#pulsePlay'); await p5.waitForTimeout(500); await p5.click('#presets button >> nth=4'); await p5.waitForTimeout(150);
  rec('E.02 pulsed', 'choosing a preset while playing stops sound (Gamma 40 Hz set)', await p5.textContent('#pulseStatus') === 'Stopped' && await p5.inputValue('#rate') === '40');
  const pc3 = await pulseCase(400, 40);
  rec('E.02 pulsed', 'Gamma 40 Hz: measured rate ≈ 40 Hz', Math.abs(pc3.e.rate - 40) < 2, 'rate ' + pc3.e.rate.toFixed(2) + ' Hz');
  await p5.click('#pulseStop');
  const pc4 = await pulseCase(400, 2);
  rec('E.02 pulsed', 'Delta 2 Hz: measured rate ≈ 2 Hz', Math.abs(pc4.e.rate - 2) < 0.3 || (pc4.e.rises <= 2 && pc4.e.duty > 0.3), 'rate ' + (isFinite(pc4.e.rate) ? pc4.e.rate.toFixed(2) : 'n/a (window ' + pc4.e.rises + ' rises)') + ', duty ' + pc4.e.duty.toFixed(2));
  await p5.click('#pulseStop');
  await p5.fill('#rate', '0'); await p5.dispatchEvent('#rate', 'change'); await p5.click('#pulsePlay'); await p5.waitForTimeout(300);
  rec('E.02 pulsed', 'invalid pulse rate (0) rejected', await p5.textContent('#pulseStatus') === 'Check frequency and pulse rate');
  await p5.fill('#rate', '5'); await p5.dispatchEvent('#rate', 'change');
  await p5.selectOption('#pd', '30'); await p5.click('#pulsePlay'); await p5.waitForTimeout(500);
  const pNow = await p5.textContent('#pulseStatus'); await p5.waitForTimeout(30200);
  rec('E.02 pulsed', '30-second duration auto-stops', pNow === 'Playing' && await p5.textContent('#pulseStatus') === 'Stopped', pNow + ' → ' + await p5.textContent('#pulseStatus'));
  // overflow in each mode at 390 px
  const pm = await newPage({ width: 390, height: 844 }, 'e02');
  await pm.goto(BASE + 'dual-frequency-lab.html', { waitUntil: 'load' });
  const ov = [];
  for (const m of ['singleTab', 'dualTab', 'pulseTab']) { await pm.click('#' + m); await pm.waitForTimeout(150); ov.push(m + ':' + await pm.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)); }
  rec('Responsive', 'E.02 at 390 px: no horizontal overflow in Single, Dual and Pulsed modes', ov.every(x => x.endsWith(':0') || /:-/.test(x)), ov.join(' '));
  if (SHOTS) { await pm.click('#pulseTab'); await pm.screenshot({ path: '/workspace/vsl-e02-v02-mobile-pulsed.png', fullPage: true }); }
  await pm.context().close();
  if (SHOTS) { await p5.click('#singleTab'); await p5.evaluate(() => window.scrollTo(0, 0)); await p5.screenshot({ path: '/workspace/vsl-e02-v02.png' }); }
  rec('E.02', 'return bar present at top', await p5.evaluate(() => document.querySelector('nav.vsl-return a').getAttribute('href') === 'index.html#entrainment'));
  await p5.context().close();


  // ---------- 4. Bio & Human Vitality ----------
  if (process.env.LIVE === '1') {
    for (const [name, url, vp] of [['Bio index', 'https://jalam1001.github.io/bio/', { width: 1280, height: 800 }], ['Bio index (mobile)', 'https://jalam1001.github.io/bio/', { width: 390, height: 844 }], ['Bio research-bio', 'https://jalam1001.github.io/bio/research-bio.html', { width: 1280, height: 800 }]]) {
      const bp = await newPage(vp, 'bio');
      const r = await bp.goto(url + '?v=' + Date.now(), { waitUntil: 'networkidle' });
      const info = await bp.evaluate(() => { const a = [...document.querySelectorAll('a[href="https://jalam1001.github.io/virtual-sound-lab/"]')]; const vlp = [...document.querySelectorAll('a[href="https://jalam1001.github.io/virtual-light-panel/"]')]; const imgs = [...document.querySelectorAll('img')]; return { vsl: a.length, vslVisible: a.some(x => x.offsetParent !== null), vlp: vlp.length, more: (document.querySelector('.more-summary .when-closed') || {}).textContent, imgs: imgs.length, broken: imgs.filter(i => i.complete && i.naturalWidth === 0).map(i => i.src), over: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
      rec('Bio', name + ': HTTP ' + r.status() + ', VSL link visible, VLP intact, images OK, no overflow', r.status() === 200 && info.vsl >= 1 && info.vslVisible && info.vlp >= 1 && info.broken.length === 0 && info.over <= 0, JSON.stringify(info));
      await bp.context().close();
    }
    for (const vp of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
      const hp = await newPage(vp, 'hvh');
      const r = await hp.goto('https://jalam1001.github.io/human-vitality-healthspan/research/?v=' + Date.now(), { waitUntil: 'networkidle' });
      await hp.evaluate(() => document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }));
      await hp.evaluate(async () => { window.scrollTo(0, document.body.scrollHeight); await new Promise(r => setTimeout(r, 800)); });
      await hp.waitForTimeout(800);
      const info = await hp.evaluate(() => { const cards = [...document.querySelectorAll('.lab-card')]; return { cards: cards.map(c => ({ t: c.querySelector('h3').textContent, href: c.querySelector('h3 a').href, img: (c.querySelector('img') || {}).currentSrc ? c.querySelector('img').currentSrc.split('/').pop() : null, nw: c.querySelector('img') ? c.querySelector('img').naturalWidth : 1, nh: c.querySelector('img') ? c.querySelector('img').naturalHeight : 1 })), diabetes: !!document.querySelector('a[href="diabetes-across-the-world/"]') && /Diabetes Across the World/.test(document.body.innerText), toc: [...document.querySelectorAll('.toc a')].map(a => a.textContent), over: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
      const labs = info.cards.filter(c => /virtual-(light-panel|sound-lab)\/$/.test(c.href));
      const ok = r.status() === 200 && labs.length === 2 && labs.some(c => c.href === 'https://jalam1001.github.io/virtual-light-panel/') && labs.some(c => c.href === 'https://jalam1001.github.io/virtual-sound-lab/') && info.cards.every(c => c.nw > 0) && info.diabetes && info.over <= 0;
      rec('HVH', 'Research page ' + vp.width + 'px: HTTP ' + r.status() + ', VLP and VSL lab cards present, all card images loaded, Diabetes entry intact, no overflow', ok, JSON.stringify(info));
      if (vp.width === 1280) { const anchor = hp.locator('.lab-card a[href="https://jalam1001.github.io/virtual-sound-lab/"]').first(); if (await anchor.count()) await anchor.scrollIntoViewIfNeeded(); await hp.screenshot({ path: '/workspace/vsl-tests/hvh-research.png' }); }
      await hp.context().close();
    }
    const dp = await newPage({ width: 1280, height: 800 }, 'hvh');
    const dr = await dp.goto('https://jalam1001.github.io/human-vitality-healthspan/research/diabetes-across-the-world/', { waitUntil: 'networkidle' });
    await dp.evaluate(() => document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }));
    await dp.waitForTimeout(1500);
    const di = await dp.evaluate(() => [...document.querySelectorAll('img')].filter(i => /diabetes-prevalence/.test(i.src)).map(i => i.src.split('/').pop() + ':' + i.naturalWidth));
    rec('HVH', 'Diabetes Across the World article still live with charts', dr.status() === 200 && di.length >= 2 && di.every(x => !/:0$/.test(x)), dr.status() + ' ' + di.join(', '));
    await dp.context().close();
  }

  // ---------- E04 — Auditory Therapeutics (structure) ----------
  {
    const fs = require('fs'), path = require('path'), crypto = require('crypto');
    const REPO = [path.resolve(__dirname, '..'), '/workspace/virtual-sound-lab'].find(d => fs.existsSync(path.join(d, 'source', 'e04-structure'))) || path.resolve(__dirname, '..');
    const E4 = 'therapeutics/';
    const SECTIONS = [
      ['01-science-of-sound-and-healing', '01', 'Science of Sound and Healing'],
      ['02-music-as-medicine', '02', 'Music as Medicine'],
      ['03-frequency-and-vibrational-therapeutics', '03', 'Frequency and Vibrational Therapeutics'],
      ['04-human-voice', '04', 'The Human Voice as a Therapeutic Instrument'],
      ['05-sound-sleep-and-restoration', '05', 'Sound, Sleep and Restoration'],
      ['06-traditional-and-cross-cultural-sound-healing', '06', 'Traditional and Cross-Cultural Sound Healing'],
      ['07-personalized-sound-therapeutics', '07', 'Personalized Sound Therapeutics'],
    ];
    const DB = E4 + 'E04-auditory-therapeutics-research.html';
    const strip = h => h.replace(/<style>[\s\S]*?<\/style>/g, ' ').replace(/<script>[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
    const get = async u => { const r = await fetch(BASE + u + (u.includes('?') ? '&' : '?') + 'v=' + Date.now()); return { status: r.status, text: r.ok ? await r.text() : '' }; };
    // tab -> E04
    const tp = await newPage({ width: 390, height: 844 }, 'e04');
    await tp.goto(BASE + '#therapeutics', { waitUntil: 'load' });
    const launch = tp.locator('#panel-therapeutics #e04-launch a[href="therapeutics/"]');
    rec('E04', 'Therapeutics tab links to the E04 entrance (therapeutics/)', await launch.count() === 1 && await launch.isVisible());
    if (await launch.count()) { await launch.click(); await tp.waitForLoadState('load'); }
    rec('E04', 'clicking the tab link opens the E04 entrance', /\/therapeutics\/$/.test(new URL(tp.url()).pathname) && (await tp.title()).includes('Auditory Therapeutics'), tp.url());
    await tp.context().close();
    const ent = await get(E4);
    rec('E04', 'entrance HTTP 200', ent.status === 200, ent.status);
    const hrefs = [...ent.text.matchAll(/class="node" href="([^"]+)"/g)].map(m => m[1]);
    rec('E04', 'entrance lists the seven sections in order 01–07 with the supplied paths', hrefs.join('|') === SECTIONS.map(s => 'sections/' + s[0] + '/index.html').join('|'), hrefs.join(', '));
    const titles = [...ent.text.matchAll(/<a class="node"[\s\S]*?<span class="num">(\d\d)<\/span>[\s\S]*?<h3>([^<]+)<\/h3>/g)].map(m => m[1] + ' ' + m[2]);
    rec('E04', 'seven section numbers and titles preserved', titles.join('|') === SECTIONS.map(s => s[1] + ' ' + s[2]).join('|'), titles.join(' | '));
    rec('E04', 'entrance links the shared research database', ent.text.includes('href="E04-auditory-therapeutics-research.html"'));
    const ip = ent.text.indexOf('id="e04-poster"'), ig = ent.text.indexOf('class="grid"');
    rec('E04', 'poster is at the top of the entrance, above the seven section links', ip > 0 && ig > ip && ip < ent.text.indexOf('<header'), 'poster@' + ip + ' grid@' + ig);
    // supplied content unchanged (text compared with source/e04-structure)
    const srcDir = path.join(REPO, 'source', 'e04-structure');
    if (fs.existsSync(srcDir)) {
      const pairs = [['index.html', E4 + 'index.html'], ['E04-auditory-therapeutics-research.html', DB], ...SECTIONS.map(s => ['sections/' + s[0] + '/index.html', E4 + 'sections/' + s[0] + '/index.html'])];
      const diffs = [];
      for (const [a, b] of pairs) {
        let src = strip(fs.readFileSync(path.join(srcDir, a), 'utf8'));
        if (a === 'index.html') src = src.replace('42 original URLs', '41 original URLs');
        if (a === 'index.html') src = src.replace('Science of Sound and Healing — planned', 'Science of Sound and Healing — available').replace('autonomic regulation Planned', 'autonomic regulation Available').replace('Music as Medicine — planned', 'Music as Medicine — available').replace('mental health · rehabilitation Planned', 'mental health · rehabilitation Available').replace('Frequency and Vibrational Therapeutics — planned', 'Frequency and Vibrational Therapeutics — available').replace('cymatics · vibration Planned', 'cymatics · vibration Available').replace('The Human Voice as a Therapeutic Instrument — planned', 'The Human Voice as a Therapeutic Instrument — available').replace('chanting · breath Planned', 'chanting · breath Available').replace('Sound, Sleep and Restoration — planned', 'Sound, Sleep and Restoration — available').replace('acoustic environment Planned', 'acoustic environment Available').replace('Traditional and Cross-Cultural Sound Healing — planned', 'Traditional and Cross-Cultural Sound Healing — available').replace('Indigenous traditions Planned', 'Indigenous traditions Available').replace('Personalized Sound Therapeutics — planned', 'Personalized Sound Therapeutics — available').replace('exposure · assessment Planned', 'exposure · assessment Available');
        if (a === 'E04-auditory-therapeutics-research.html') src = src.replace('Research-to-design mapping only; implementation deliberately deferred until the evidence base is approved.', 'Research-to-design mapping; related interactive models and observation tools are published in E04 sections 01–07.');
        // entry 2.2 in source/ now already carries the open E04.01 link and the 41 count (approved change); compared as is
        if (a === 'sections/01-science-of-sound-and-healing/index.html') src = strip(fs.readFileSync(path.join(REPO, 'source', 'e04-01', 'index.html'), 'utf8'));
        if (a === 'sections/02-music-as-medicine/index.html' || a === 'sections/03-frequency-and-vibrational-therapeutics/index.html' || a === 'sections/04-human-voice/index.html' || a === 'sections/05-sound-sleep-and-restoration/index.html' || a === 'sections/06-traditional-and-cross-cultural-sound-healing/index.html' || a === 'sections/07-personalized-sound-therapeutics/index.html') continue; // E04.02 checked by recorded SHA-256 below
        let dep = strip((await get(b)).text).replace('← E04 — Auditory Therapeutics Virtual Sound Laboratory · Therapeutics ', '').replace('← Virtual Sound Laboratory', 'Virtual Sound Laboratory').replace(' Virtual Sound Laboratory · Therapeutics', '');
        if (src !== dep) diffs.push(a);
      }
      rec('E04', 'supplied text unchanged: entrance (apart from sections 01–07 status → Available), database (apart from the release wording change), and sections 02–07 checked by recorded SHA-256 below; and section 01 = supplied E04.01 page', diffs.length === 0, diffs.join(', ') || 'all 9 pages identical');
      const dbSrc = fs.readFileSync(path.join(srcDir, 'E04-auditory-therapeutics-research.html'), 'utf8');
      const dbDep = (await get(DB)).text;
      const links = h => [...h.matchAll(/href="(https?:[^"]+)"/g)].map(m => m[1]).join('\n');
      rec('E04', 'database external links identical to the supplied file (entry 2.2 change is in source/ too)', links(dbSrc) === links(dbDep));
    }
    const db = await get(DB);
    const nrec = (db.text.match(/class="record"/g) || []).length;
    rec('E04', 'research database HTTP 200 with 81 records', db.status === 200 && nrec === 81, db.status + ' · ' + nrec + ' records');
    for (const [slug, num, title] of SECTIONS) {
      const u = E4 + 'sections/' + slug + '/';
      const r = await get(u);
      const h1 = (r.text.match(/<h1(?:\s[^>]*)?>([^<]+)<\/h1>/) || [])[1];
      rec('E04', 'section ' + num + ' ' + title + ': HTTP 200, title, back link, database link', r.status === 200 && h1 === title && r.text.includes('href="../../index.html"') && r.text.includes('href="../../E04-auditory-therapeutics-research.html"'), r.status + ' · ' + h1);
    }
    const png = Buffer.from(await (await fetch(BASE + E4 + 'assets/e04-auditory-therapeutics-poster.png?v=' + Date.now())).arrayBuffer());
    const ph = crypto.createHash('sha256').update(png).digest('hex');
    rec('E04', 'original poster PNG served unchanged (SHA-256)', ph === '70fd2bff483b2a3145d1d3f28a50f884ec30881d0bf9dcb548ce4efe13b6c1dd', ph.slice(0, 16) + ' · ' + png.length + ' bytes');
    for (const [vpName, vp] of [['mobile 390', { width: 390, height: 844 }], ['tablet 768', { width: 768, height: 1024 }], ['desktop 1280', { width: 1280, height: 800 }]]) {
      const pp = await newPage(vp, 'e04');
      const pages = [[E4, 'entrance'], ...SECTIONS.map(s => [E4 + 'sections/' + s[0] + '/', 'section ' + s[1]]), [DB, 'database'], ['index.html#therapeutics', 'Therapeutics tab']];
      const ov = [], bad = [];
      for (const [u, label] of pages) {
        const r = await pp.goto(BASE + u, { waitUntil: 'load' });
        await pp.evaluate(() => document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }));
        await pp.waitForTimeout(250);
        const o = await pp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        ov.push(label + ':' + o);
        if (r.status() !== 200 || o > 0) bad.push(label + ' ' + r.status() + ' overflow ' + o);
        if (label === 'entrance') {
          const pi = await pp.evaluate(() => { const i = document.getElementById('e04-poster'); const b = i.getBoundingClientRect(); const m = i.closest('main').getBoundingClientRect(); const cs = getComputedStyle(i.closest('main')); const inner = m.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); const first = document.querySelector('.grid').getBoundingClientRect().top; return { nw: i.naturalWidth, nh: i.naturalHeight, w: b.width, h: b.height, inner, above: b.bottom <= first, src: i.currentSrc.split('/').pop() }; });
          const ratio = pi.w / pi.h;
          rec('E04', vpName + ': poster renders, full width of the content area, aspect ratio 3:2 preserved, above the section links', pi.nw > 0 && Math.abs(ratio - 1.5) < 0.01 && Math.abs(pi.w - pi.inner) < 1.5 && pi.above, JSON.stringify({ ...pi, ratio: ratio.toFixed(4), w: Math.round(pi.w), h: Math.round(pi.h) }));
          if (vp.width === 390 && process.env.SHOTS === '1') await pp.screenshot({ path: '/workspace/vsl-e04-mobile.png', fullPage: true });
        }
      }
      rec('E04', vpName + ': entrance, 7 sections, database and Therapeutics tab return 200 with no horizontal overflow', bad.length === 0, ov.join(' '));
      await pp.context().close();
    }
    // navigation by clicking
    const np = await newPage({ width: 390, height: 844 }, 'e04');
    await np.goto(BASE + E4, { waitUntil: 'load' });
    await np.click('a.node[href="sections/05-sound-sleep-and-restoration/index.html"]'); await np.waitForLoadState('load');
    const s4 = np.url();
    await np.click('.crumb a[href="../../E04-auditory-therapeutics-research.html"]'); await np.waitForLoadState('load');
    const dbU = np.url();
    await np.click('.e04-return a[href="index.html"]'); await np.waitForLoadState('load');
    const backE = np.url();
    await np.click('.top a[href="../index.html#therapeutics"]'); await np.waitForLoadState('load');
    const backT = np.url();
    rec('E04', 'click navigation: entrance → section 05 → database → entrance → Therapeutics tab', /sections\/05-sound-sleep-and-restoration\//.test(s4) && dbU.endsWith('E04-auditory-therapeutics-research.html') && /\/therapeutics\/(index\.html)?$/.test(backE) && backT.endsWith('#therapeutics'), [s4, dbU, backE, backT].map(u => u.replace(BASE, '')).join(' → '));
    await np.context().close();
  }


  // ---------- E04.01 — Science of Sound and Healing (published section) ----------
  {
    const fs = require('fs'), path = require('path'), crypto = require('crypto');
    const REPO = [path.resolve(__dirname, '..'), '/workspace/virtual-sound-lab'].find(d => fs.existsSync(path.join(d, 'source', 'e04-01'))) || path.resolve(__dirname, '..');
    const S1 = 'therapeutics/sections/01-science-of-sound-and-healing/';
    const sha = b => crypto.createHash('sha256').update(b).digest('hex');
    const html = Buffer.from(await (await fetch(BASE + S1 + '?v=' + Date.now())).arrayBuffer());
    const png = Buffer.from(await (await fetch(BASE + S1 + 'assets/poster.png?v=' + Date.now())).arrayBuffer());
    const srcHtml = fs.readFileSync(path.join(REPO, 'source', 'e04-01', 'index.html'));
    const srcPng = fs.readFileSync(path.join(REPO, 'source', 'e04-01', 'poster.png'));
    rec('E04.01', 'deployed index.html byte-identical to supplied file', sha(html) === sha(srcHtml), sha(html).slice(0, 16));
    rec('E04.01', 'deployed assets/poster.png byte-identical to supplied poster', sha(png) === sha(srcPng), sha(png).slice(0, 16) + ' · ' + png.length + ' bytes');
    const hs = html.toString('utf8');
    rec('E04.01', 'poster is the supplied <img class="poster" src="assets/poster.png"> (one image, not embedded)', (hs.match(/<img\b/g) || []).length === 1 && hs.includes('<img class="poster" src="assets/poster.png"') && !hs.includes('data:image'));
    const ent = await (await fetch(BASE + 'therapeutics/?v=' + Date.now())).text();
    const states = [...ent.matchAll(/<span class="num">(\d\d)<\/span>[\s\S]*?<span class="state">([^<]+)<\/span>/g)].map(m => m[1] + ':' + m[2]);
    rec('E04.01', 'entrance: sections 01–07 Available', states.join(' ') === '01:Available 02:Available 03:Available 04:Available 05:Available 06:Available 07:Available', states.join(' '));
    // sections 05–07 are published (E04.05–E04.07) and checked by recorded SHA-256 below

    for (const [vpName, vp, mob] of [['mobile 360', { width: 360, height: 780 }, true], ['mobile 390', { width: 390, height: 844 }, true], ['desktop 1280', { width: 1280, height: 800 }, false]]) {
      const ctx = await browser.newContext(mob ? { viewport: vp, hasTouch: true, isMobile: true } : { viewport: vp });
      const p = await ctx.newPage();
      const perrs = [];
      p.on('pageerror', e => perrs.push(e.message));
      p.on('console', m => { if (m.type() === 'error') perrs.push(m.text()); });
      const r = await p.goto(BASE + S1, { waitUntil: 'load' });
      const info = await p.evaluate(() => { const i = document.querySelector('img.poster'); const b = i.getBoundingClientRect(); const prev = i.previousElementSibling; return { n: document.querySelectorAll('img').length, nw: i.naturalWidth, nh: i.naturalHeight, w: b.width, h: b.height, top: b.top, prev: prev && prev.className, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, mainW: document.querySelector('main').clientWidth }; });
      rec('E04.01', vpName + ': page opens, poster visible at top (right after breadcrumb and hidden h1), loaded', r.status() === 200 && info.n === 1 && info.nw === 1536 && info.w > 0 && info.top < 120 && info.prev === 'visually-hidden', JSON.stringify({ ...info, w: Math.round(info.w), h: Math.round(info.h), top: Math.round(info.top) }));
      rec('E04.01', vpName + ': poster aspect ratio 3:2 preserved, no horizontal overflow', Math.abs(info.w / info.h - 1.5) < 0.01 && info.over <= 0, (info.w / info.h).toFixed(4) + ' · overflow ' + info.over);
      const anchors = [];
      let badA = 0;
      for (const a of ['pathway', 'brain', 'reward', 'autonomic', 'endocrine', 'evidence']) {
        await p.evaluate(() => window.scrollTo(0, 0));
        await p.click('.nav a[href="#' + a + '"]');
        await p.waitForTimeout(1000);
        const st = await p.evaluate(id => { const s = document.getElementById(id).getBoundingClientRect(); const n = document.querySelector('.nav').getBoundingClientRect(); return { hash: location.hash, top: Math.round(s.top), bottom: Math.round(s.bottom), navBottom: Math.round(n.bottom), vh: innerHeight }; }, a);
        anchors.push(a + st.hash + '@' + st.top);
        if (!(st.hash === '#' + a && st.bottom > st.navBottom && st.top < st.vh && st.top >= st.navBottom - 1)) badA++;
      }
      rec('E04.01', vpName + ': all six topic anchors work', badA === 0, anchors.join(' '));
      if (vp.width === 390 && process.env.SHOTS === '1') { await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300); await p.screenshot({ path: '/workspace/vsl-e04-01-mobile.png', fullPage: true }); }
      const stages = [];
      for (let i = 0; i < 5; i++) { await p.click('[data-stage="' + i + '"]'); stages.push(await p.evaluate(i => document.getElementById('stageTitle').textContent + '/' + document.querySelector('[data-stage="' + i + '"]').getAttribute('aria-pressed'), i)); }
      rec('E04.01', vpName + ': five stage controls change diagram text', new Set(stages).size === 5 && stages.every(s => s.endsWith('/true')), stages.join(' | '));
      await p.click('#playPath');
      const a0 = await p.evaluate(() => document.getElementById('stageTitle').textContent + '/' + document.getElementById('playPath').textContent);
      await p.waitForTimeout(1500);
      const a1 = await p.evaluate(() => document.getElementById('stageTitle').textContent);
      await p.click('#playPath');
      const a2 = await p.evaluate(() => document.getElementById('stageTitle').textContent);
      await p.waitForTimeout(1700);
      const a3 = await p.evaluate(() => document.getElementById('stageTitle').textContent + '/' + document.getElementById('playPath').textContent);
      const b0 = a3.split('/')[0];
      await p.click('#nextStage');
      const b1 = await p.evaluate(() => document.getElementById('stageTitle').textContent);
      rec('E04.01', vpName + ': trace journey, pause, next stage', a0 === 'Air-pressure wave/Pause' && a1 !== 'Air-pressure wave' && a2 === a3.split('/')[0] && a3.endsWith('/Trace journey') && b1 !== b0, [a0, a1, a3, b0 + '->' + b1].join(' ; '));
      const nets = [];
      for (const n of ['auditory', 'motor', 'reward', 'memory', 'attention', 'plasticity']) { await p.click('[data-net="' + n + '"]'); nets.push(await p.evaluate(() => document.getElementById('netTitle').textContent + '|' + document.getElementById('netText').textContent)); }
      rec('E04.01', vpName + ': six brain-network nodes show matching text', new Set(nets).size === 6, nets.map(x => x.split('|')[0]).join(' | '));
      const emo = [];
      for (const e of ['new', 'memory', 'context']) { await p.click('[data-emotion="' + e + '"]'); emo.push(await p.evaluate(() => document.getElementById('emotionTitle').textContent + '|' + document.getElementById('emotionText').textContent)); }
      rec('E04.01', vpName + ': three emotion choices change explanatory text', new Set(emo).size === 3, emo.map(x => x.split('|')[0]).join(' | '));
      const snap = () => p.evaluate(() => { const c = document.getElementById('respCanvas'); return { img: c.toDataURL(), ro: document.getElementById('respOut').textContent, co: document.getElementById('coupling').value, sum: document.getElementById('respSummary').textContent, rv: document.getElementById('respRate').value }; });
      const d0 = await snap();
      await p.locator('#respRate').fill('18'); await p.locator('#respRate').dispatchEvent('input');
      const d1 = await snap();
      await p.locator('#coupling').fill('0'); await p.locator('#coupling').dispatchEvent('input');
      const d2 = await snap();
      const flat = await p.evaluate(() => { const c = document.getElementById('respCanvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const rows = new Set(); for (let i = 0; i < d.length; i += 4) { if (d[i] > 230 && d[i + 1] > 180 && d[i + 1] < 225 && d[i + 2] > 100 && d[i + 2] < 150) rows.add(Math.floor(i / 4 / c.width)); } const rr = [...rows]; return rr.length ? Math.max(...rr) - Math.min(...rr) : -1; });
      await p.click('#resetResp');
      const d3 = await snap();
      rec('E04.01', vpName + ': respiratory model sliders redraw; amplitude 0 gives flat heart-rate curve; Reset restores', d1.img !== d0.img && d1.ro === '18 breaths/min' && d2.img !== d1.img && /from 70 to 70 bpm/.test(d2.sum) && flat >= 0 && flat <= 4 && d3.rv === '12' && d3.img === d0.img, JSON.stringify({ r: d1.ro, flatSpanPx: flat, reset: d3.rv }));
      const qs = p.locator('.question');
      const nq = await qs.count();
      let fbOk = nq > 0;
      for (let i = 0; i < nq; i++) {
        const ans = await qs.nth(i).getAttribute('data-answer');
        await qs.nth(i).locator('button[data-choice="' + ans + '"]').click();
        if (!(await qs.nth(i).locator('.feedback').textContent()).startsWith('Yes.')) fbOk = false;
        const wrong = ['mechanism', 'clinical', 'unsupported'].find(c => c !== ans);
        await qs.nth(i).locator('button[data-choice="' + wrong + '"]').click();
        if (!(await qs.nth(i).locator('.feedback').textContent()).startsWith('Not quite.')) fbOk = false;
      }
      await p.click('#resetEvidence');
      const cleared = await p.evaluate(() => [...document.querySelectorAll('.question .feedback')].every(f => f.textContent === '') && !document.querySelector('.question button.selected'));
      rec('E04.01', vpName + ': evidence challenge feedback and reset', fbOk && cleared, nq + ' questions');
      const rel = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => !h.startsWith('#') && !/^https?:/.test(h)))]);
      const codes = [];
      for (const h of rel) codes.push(h + '=' + (await p.request.get(new URL(h, BASE + S1).href)).status());
      rec('E04.01', vpName + ': shared research, back and E04.02 links resolve', rel.includes('../../index.html') && rel.includes('../../E04-auditory-therapeutics-research.html') && rel.includes('../02-music-as-medicine/index.html') && codes.every(c => c.endsWith('=200')), codes.join(' '));
      rec('E04.01', vpName + ': no JavaScript runtime errors', perrs.length === 0, perrs.join(' | ') || 'none');
      await ctx.close();
    }

    // beat task
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
      const p = await ctx.newPage();
      await p.addInitScript(() => { window.__aud = { created: 0, starts: 0 }; const OA = window.AudioContext; if (OA) { window.AudioContext = function (...a) { window.__aud.created++; return new OA(...a); }; window.AudioContext.prototype = OA.prototype; } const oo = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (...a) { window.__aud.starts++; return oo.apply(this, arguments); }; });
      await p.goto(BASE + S1, { waitUntil: 'load' });
      const st = () => p.evaluate(() => ({ status: document.getElementById('beatStatus').textContent, last: document.getElementById('lastBeat').textContent, rm: document.getElementById('regularMean').textContent, rc: document.getElementById('regularCount').textContent, vm: document.getElementById('variableMean').textContent, vc: document.getElementById('variableCount').textContent, tapDis: document.getElementById('tapBeat').disabled, sound: document.getElementById('soundCue').checked, aud: window.__aud }));
      const s0 = await st();
      rec('E04.01', 'beat: default silent, no audio created on load', !s0.sound && s0.aud.created === 0 && s0.aud.starts === 0, JSON.stringify(s0.aud));
      async function trial(mode) {
        await p.selectOption('#beatMode', mode);
        await p.locator('#startBeat').tap();
        const seen = new Set();
        const t0 = Date.now();
        while (Date.now() - t0 < 9000) {
          const v = await p.evaluate(() => document.getElementById('pulse').textContent);
          if (/^[1-4]$/.test(v)) seen.add(v);
          if (seen.size === 4 && await p.evaluate(() => !document.getElementById('tapBeat').disabled)) break;
          await p.waitForTimeout(15);
        }
        await p.locator('#tapBeat').tap();
        return [...seen].sort().join('');
      }
      const c1 = await trial('regular'); const s1 = await st();
      const c2 = await trial('regular'); const s2 = await st();
      const c3 = await trial('variable'); const s3 = await st();
      const signed = s => /Last trial: \d+ ms (early|late|off)\. \(Signed error [+-]?\d+ ms\.\)/.test(s.last);
      rec('E04.01', 'beat: regular and variable trials show four cues, record tap, show signed last-trial error and mode-specific stats', c1 === '1234' && c2 === '1234' && c3 === '1234' && signed(s1) && signed(s3) && /Regular · 2 trials/.test(s2.rc) && /Variable · 1 trial/.test(s3.vc) && /Regular · 2 trials/.test(s3.rc) && /^\d+ ms$/.test(s3.rm) && /^\d+ ms$/.test(s3.vm), JSON.stringify({ c1, c2, c3, last: s3.last, rm: s3.rm, rc: s3.rc, vm: s3.vm, vc: s3.vc }));
      await p.selectOption('#beatMode', 'regular');
      await p.locator('#startBeat').tap(); await p.waitForTimeout(500); await p.locator('#cancelBeat').tap();
      const s4 = await st();
      rec('E04.01', 'beat: cancel ends trial without recording', s4.status === 'Trial cancelled.' && /Regular · 2 trials/.test(s4.rc) && s4.tapDis, s4.status + ' · ' + s4.rc);
      await p.locator('#startBeat').tap();
      await p.waitForFunction(() => /No tap recorded/.test(document.getElementById('beatStatus').textContent), null, { timeout: 10000 }).catch(() => {});
      const s5 = await st();
      rec('E04.01', 'beat: missed trial not counted', /No tap recorded/.test(s5.status) && /Regular · 2 trials/.test(s5.rc), s5.status + ' · ' + s5.rc);
      await p.locator('#startBeat').tap(); await p.waitForTimeout(400);
      await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
      const s6 = await st();
      await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); });
      rec('E04.01', 'beat: hidden tab cancels running trial', /hidden/.test(s6.status) && s6.tapDis, s6.status);
      await p.locator('#resetBeat').tap();
      const s7 = await st();
      rec('E04.01', 'beat: clear results', s7.rm === '—' && s7.vm === '—' && /0 trials/.test(s7.rc) && /0 trials/.test(s7.vc) && s7.last === 'No completed trial.', JSON.stringify({ rm: s7.rm, vm: s7.vm }));
      await p.locator('#soundCue').tap(); await p.waitForTimeout(300);
      const s8 = await st();
      rec('E04.01', 'beat: enabling click option alone plays nothing', s8.aud.starts === 0, JSON.stringify(s8.aud));
      await p.locator('#startBeat').tap(); await p.waitForTimeout(3300);
      const s9 = await st();
      rec('E04.01', 'beat: click cues play only after interaction, on the cues (≤4)', s9.aud.created === 1 && s9.aud.starts >= 1 && s9.aud.starts <= 4, JSON.stringify(s9.aud));
      await ctx.close();
    }
  }


  // ---------- E04.02 — Music as Medicine (published section; stored once, checked by recorded SHA-256) ----------
  {
    const crypto = require('crypto');
    const S2 = 'therapeutics/sections/02-music-as-medicine/';
    const sha = b => crypto.createHash('sha256').update(b).digest('hex');
    const h2 = Buffer.from(await (await fetch(BASE + S2 + '?v=' + Date.now())).arrayBuffer());
    const p2 = await fetch(BASE + S2 + 'assets/poster.png?v=' + Date.now());
    const png2 = Buffer.from(await p2.arrayBuffer());
    rec('E04.02', 'deployed index.html byte-identical to supplied file (SHA-256)', sha(h2) === 'ac86168ecdcf43e0a429c54c5a2b2d706b79ec8189891bb8c06b13448813b158', sha(h2).slice(0, 16));
    rec('E04.02', 'deployed assets/poster.png byte-identical to supplied poster (SHA-256)', p2.status === 200 && sha(png2) === '5c0fffd323ddd4976c3ea3ec37bbbc39902a332fdbc5b466a42e5e7bb7856b74', p2.status + ' · ' + sha(png2).slice(0, 16) + ' · ' + png2.length + ' bytes');
    const h2s = h2.toString('utf8');
    rec('E04.02', 'poster is the supplied <img class="poster" src="assets/poster.png"> exactly once, not embedded', (h2s.match(/<img\b/g) || []).length === 1 && h2s.includes('<img class="poster" src="assets/poster.png"') && !h2s.includes('data:image'));
    const repoRoot = ['/workspace/virtual-sound-lab', require('path').resolve(__dirname, '..')].find(d => require('fs').existsSync(require('path').join(d, 'therapeutics')));
    if (repoRoot) {
      const files = require('child_process').execSync('git -C ' + repoRoot + ' ls-files --cached --others --exclude-standard', { encoding: 'utf8' }).split('\n').filter(Boolean);
      const copies = files.filter(f => { try { const b = require('fs').readFileSync(require('path').join(repoRoot, f)); return b.length === png2.length && sha(b) === sha(png2); } catch (e) { return false; } });
      const zips = files.filter(f => /e04-02/i.test(f));
      rec('E04.02', 'poster stored only once in the repo (sections/02-music-as-medicine/assets/poster.png), no E04.02 archive under source/', copies.length === 1 && copies[0] === S2 + 'assets/poster.png' && zips.length === 0, 'copies: ' + copies.join(', ') + (zips.length ? ' · archives: ' + zips.join(', ') : ''));
    }
    const clip2 = p => p.evaluate(() => {
      const bad = [];
      const vw = document.documentElement.clientWidth;
      for (const el of document.querySelectorAll('main *')) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || el.closest('.nav') || el.classList.contains('visually-hidden')) continue;
        const b = el.getBoundingClientRect();
        if (b.width === 0 && b.height === 0) continue;
        if (b.right > vw + 1 || b.left < -1) bad.push('offscreen:' + el.tagName + (el.id ? '#' + el.id : ''));
        if ((el.tagName === 'BUTTON' || el.tagName === 'LABEL' || el.tagName === 'OUTPUT') && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) && cs.overflow !== 'visible') bad.push('clipped:' + (el.textContent || '').trim().slice(0, 30));
      }
      return { over: document.documentElement.scrollWidth - vw, bad };
    });
    for (const [vpName, vp, mob] of [['mobile 360', { width: 360, height: 780 }, true], ['mobile 390', { width: 390, height: 800 }, true], ['desktop 1280', { width: 1280, height: 800 }, false]]) {
      const ctx = await browser.newContext(mob ? { viewport: vp, hasTouch: true, isMobile: true } : { viewport: vp });
      const p = await ctx.newPage();
      const perrs = [];
      p.on('pageerror', e => perrs.push(e.message));
      p.on('console', m => { if (m.type() === 'error') perrs.push(m.text()); });
      const r = await p.goto(BASE + S2, { waitUntil: 'load' });
      const info = await p.evaluate(() => { const i = document.querySelector('img.poster'); const b = i.getBoundingClientRect(); const bg = [...document.querySelectorAll('*')].filter(e => /url\(/.test(getComputedStyle(e).backgroundImage)).length; return { imgs: document.querySelectorAll('img').length, pictures: document.querySelectorAll('picture').length, bg, nw: i.naturalWidth, w: b.width, h: b.height, top: b.top, prev: i.previousElementSibling.className }; });
      rec('E04.02', vpName + ': page opens, exactly one image on the page (poster at top), loaded', r.status() === 200 && info.imgs === 1 && info.pictures === 0 && info.bg === 0 && info.nw === 1536 && info.top < 120 && info.prev === 'visually-hidden', JSON.stringify({ ...info, w: Math.round(info.w), h: Math.round(info.h), top: Math.round(info.top) }));
      let c = await clip2(p);
      rec('E04.02', vpName + ': poster ratio 3:2, no horizontal overflow or clipping', Math.abs(info.w / info.h - 1.5) < 0.01 && c.over <= 0 && c.bad.length === 0, (info.w / info.h).toFixed(4) + ' · overflow ' + c.over + ' ' + c.bad.join(', '));
      if (vp.width === 390 && process.env.SHOTS === '1') { await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300); await p.screenshot({ path: '/workspace/vsl-e04-02-mobile.png' }); }
      const anchors = []; let badA = 0;
      for (const a of ['approaches', 'mental', 'dementia', 'rehab', 'pain', 'evidence']) {
        await p.evaluate(() => window.scrollTo(0, 0));
        await p.click('.nav a[href="#' + a + '"]');
        await p.waitForTimeout(1000);
        const st = await p.evaluate(id => { const s = document.getElementById(id).getBoundingClientRect(); const n = document.querySelector('.nav').getBoundingClientRect(); return { hash: location.hash, top: Math.round(s.top), bottom: Math.round(s.bottom), nb: Math.round(n.bottom), vh: innerHeight }; }, a);
        anchors.push(a + st.hash + '@' + st.top);
        if (!(st.hash === '#' + a && st.bottom > st.nb && st.top < st.vh && st.top >= st.nb - 1)) badA++;
      }
      rec('E04.02', vpName + ': six topic anchors work', badA === 0, anchors.join(' '));
      const modes = [];
      for (const m of ['receptive', 'active', 'rhythm', 'voice', 'group', 'personal']) { await p.click('[data-mode="' + m + '"]'); modes.push(await p.evaluate(() => ['modeTitle', 'modeText', 'modeMeasure'].map(id => document.getElementById(id).textContent).join('|'))); }
      rec('E04.02', vpName + ': six intervention choices update descriptions and sample outcome', new Set(modes).size === 6 && new Set(modes.map(x => x.split('|')[2])).size === 6, modes.map(x => x.split('|')[0]).join(' | '));
      const dem = {};
      for (const d of ['mood', 'agitation', 'cognition']) { await p.click('[data-dem="' + d + '"]'); dem[d] = await p.evaluate(() => ({ x: document.getElementById('demText').textContent, plot: document.getElementById('demPlot').innerHTML, txt: document.getElementById('demPlot').textContent })); }
      const ciOk = d => { const m = d.txt.match(/95% CI (−?[\d.]+) to (−?[\d.]+)/); if (!m) return false; const lo = parseFloat(m[1].replace('−', '-')), hi = parseFloat(m[2].replace('−', '-')); const ci = d.plot.match(/plot-ci" style="left: ([\d.]+)%; width: ([\d.]+)%/); const zp = parseFloat((d.plot.match(/plot-zero" style="left: ([\d.]+)%/) || [])[1]); if (!ci) return false; const l = parseFloat(ci[1]), rr = l + parseFloat(ci[2]); const crosses = lo < 0 && hi > 0; return crosses ? (l < zp && rr > zp) : !(l < zp && rr > zp); };
      rec('E04.02', vpName + ': dementia selector changes plot, estimate/CI and explanation; CIs crossing zero drawn on both sides', new Set(Object.values(dem).map(d => d.plot)).size === 3 && new Set(Object.values(dem).map(d => d.x)).size === 3 && Object.values(dem).every(ciOk), Object.entries(dem).map(([k, d]) => k + ': ' + d.txt.replace(/\s+/g, ' ').slice(0, 40)).join(' || '));
      const tsnap = () => p.evaluate(() => ({ img: document.getElementById('timingCanvas').toDataURL(), so: document.getElementById('stepOut').textContent, co: document.getElementById('cueOut').textContent, sum: document.getElementById('timingSummary').textContent, sv: document.getElementById('stepRate').value, cv: document.getElementById('cueRate').value, btn: document.getElementById('animateCue').textContent }));
      const t0 = await tsnap();
      await p.locator('#stepRate').fill('70'); await p.locator('#stepRate').dispatchEvent('input');
      const t1 = await tsnap();
      await p.locator('#cueRate').fill('115'); await p.locator('#cueRate').dispatchEvent('input');
      const t2 = await tsnap();
      await p.click('#matchCue');
      const t3 = await tsnap();
      const align = await p.evaluate(() => { const c = document.getElementById('timingCanvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const cols = (test) => { const s = new Set(); for (let i = 0; i < d.length; i += 4) { if (test(d[i], d[i + 1], d[i + 2])) s.add((i / 4) % c.width); } return [...s].sort((a, b) => a - b); }; const runs = arr => { const r = []; for (const v of arr) { if (!r.length || v - r[r.length - 1].end > 2) r.push({ start: v, end: v }); else r[r.length - 1].end = v; } return r.map(q => (q.start + q.end) / 2); }; const steps = runs(cols((r, g, b) => r > 100 && r < 150 && g > 210 && b > 185 && b < 225)); const cues = runs(cols((r, g, b) => r > 240 && g > 185 && g < 225 && b > 105 && b < 150)); return { steps: steps.length, cues: cues.length, maxDiff: steps.length === cues.length ? Math.max(...steps.map((s, i) => Math.abs(s - cues[i]))) : -1 }; });
      await p.click('#animateCue'); await p.waitForTimeout(600);
      const t4 = await tsnap();
      await p.click('#animateCue'); await p.waitForTimeout(100);
      const t5 = await tsnap();
      await p.click('#animateCue'); await p.waitForTimeout(300);
      await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
      await p.waitForTimeout(100);
      const t6 = await tsnap();
      await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); });
      await p.locator('#stepRate').fill('60'); await p.locator('#stepRate').dispatchEvent('input');
      await p.click('#resetCue');
      const t7 = await tsnap();
      rec('E04.02', vpName + ': rhythm sliders, match (markers align), animate/stop, hidden-tab cancel, reset', t1.img !== t0.img && t1.so === '70 steps/min' && t2.img !== t1.img && t2.co === '115 beats/min' && t3.cv === t3.sv && /align/.test(t3.sum) && align.steps > 3 && align.maxDiff >= 0 && align.maxDiff <= 2 && t4.btn === 'Stop animation' && t4.img !== t3.img && t5.btn === 'Animate timeline' && t6.btn === 'Animate timeline' && t7.sv === '85' && t7.cv === '100', JSON.stringify({ align, t4: t4.btn, t5: t5.btn, t6: t6.btn, reset: t7.sv + '/' + t7.cv }));
      const ctxs = [];
      for (const k of ['procedure', 'pain', 'cancer', 'distress']) { await p.click('[data-context="' + k + '"]'); ctxs.push(await p.evaluate(() => document.getElementById('contextTitle').textContent + '|' + document.getElementById('contextText').textContent)); }
      rec('E04.02', vpName + ': four clinical contexts show distinct guidance', new Set(ctxs).size === 4, ctxs.map(x => x.split('|')[0]).join(' | '));
      const ev = [];
      for (const s of ['depression', 'stress', 'dementia', 'stroke', 'parkinson', 'surgery', 'cancer']) {
        await p.click('[data-study="' + s + '"]');
        const n = await p.locator('#metric option').count();
        for (let i = 0; i < n; i++) {
          await p.selectOption('#metric', String(i));
          ev.push({ s, ...(await p.evaluate(() => ({ metric: document.getElementById('metric').selectedOptions[0].textContent, cert: document.getElementById('certainty').textContent, scope: document.getElementById('studyScope').textContent, comp: document.getElementById('studyCompare').textContent, plot: document.getElementById('studyPlot').textContent.replace(/\s+/g, ' '), interp: document.getElementById('studyInterpret').textContent, limit: document.getElementById('studyLimit').textContent, link: document.getElementById('studyLink').href, linkVisible: document.getElementById('studyLink').getBoundingClientRect().width > 0 }))) });
        }
      }
      const miss = ev.filter(e => !(e.comp && e.scope && e.cert && e.limit && e.interp && e.link.startsWith('http') && e.linkVisible && e.plot));
      const park = ev.filter(e => e.s === 'parkinson'), stress = ev.filter(e => e.s === 'stress');
      const quant = ev.filter(e => e.s !== 'parkinson' && e.s !== 'stress');
      rec('E04.02', vpName + ': evidence explorer, all ' + ev.length + ' study/metric combinations show comparator, scope, certainty, interpretation, limitation, source', miss.length === 0, miss.map(e => e.s + '/' + e.metric).join(', ') || 'ok');
      rec('E04.02', vpName + ": Parkinson's qualitative; stress point estimates with intervals explicitly omitted; others show estimate, CI, units, direction", park.length === 2 && park.every(e => !/95% CI|point estimate/.test(e.plot)) && stress.length === 2 && stress.every(e => /point estimate only/.test(e.plot) && !/95% CI/.test(e.plot)) && /not displayed/.test(stress[0].limit) && quant.every(e => /95% CI/.test(e.plot) && /favors|increased|shorter/.test(e.plot)) && await p.evaluate(() => /individually scaled and should not be visually compared/.test(document.body.innerText)), park.length + ' parkinson, ' + stress.length + ' stress, ' + quant.length + ' quantitative');
      const tr = () => p.evaluate(() => ({ mb: document.getElementById('musicBar').style.width, b: document.getElementById('betweenChange').textContent, i: document.getElementById('trialInterpret').textContent, mv: document.getElementById('afterMusic').value, cv: document.getElementById('afterControl').value }));
      const r0 = await tr();
      await p.locator('#afterMusic').fill('3'); await p.locator('#afterMusic').dispatchEvent('input');
      const r1 = await tr();
      await p.locator('#afterControl').fill('3'); await p.locator('#afterControl').dispatchEvent('input');
      const r2 = await tr();
      await p.locator('#afterMusic').fill('6'); await p.locator('#afterMusic').dispatchEvent('input');
      const r3 = await tr();
      await p.click('#resetTrial');
      const r4 = await tr();
      rec('E04.02', vpName + ': synthetic trial lab updates bars and signed difference; equal → 0; reversed → negative; reset → 4 and 5', r1.mb !== r0.mb && r1.b === '2.0' && /^0(\.0)?$/.test(r2.b) && /^−3(\.0)?$/.test(r3.b) && r4.mv === '4' && r4.cv === '5' && r4.b === r0.b, JSON.stringify({ r0: r0.b, r1: r1.b, r2: r2.b, r3: r3.b, reset: r4.mv + '/' + r4.cv }));
      c = await clip2(p);
      rec('E04.02', vpName + ': after interactions no overflow or clipping', c.over <= 0 && c.bad.length === 0, 'overflow ' + c.over + ' ' + c.bad.join(', '));
      const rel = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => !h.startsWith('#') && !/^https?:/.test(h)))]);
      const codes = [];
      for (const h of rel) codes.push(h + '=' + (await p.request.get(new URL(h, BASE + S2).href)).status());
      rec('E04.02', vpName + ': entrance, shared research, previous/next links resolve', ['../../index.html', '../../E04-auditory-therapeutics-research.html', '../01-science-of-sound-and-healing/index.html', '../03-frequency-and-vibrational-therapeutics/index.html'].every(h => rel.includes(h)) && codes.every(x => x.endsWith('=200')), codes.join(' '));
      rec('E04.02', vpName + ': no JavaScript runtime errors', perrs.length === 0, perrs.join(' | ') || 'none');
      await ctx.close();
    }
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
      const p = await ctx.newPage();
      await p.goto(BASE + S2, { waitUntil: 'load' });
      const before = await p.evaluate(() => document.getElementById('timingCanvas').toDataURL());
      await p.click('#animateCue'); await p.waitForTimeout(700);
      const after = await p.evaluate(() => ({ img: document.getElementById('timingCanvas').toDataURL(), btn: document.getElementById('animateCue').textContent, sum: document.getElementById('timingSummary').textContent }));
      rec('E04.02', 'reduced motion prevents timeline animation', after.img === before && after.btn === 'Animate timeline' && /reduced motion/.test(after.sum), after.btn);
      await ctx.close();
    }
  }


  // ---------- E04.03 and E04.04 (published sections; stored once, checked by recorded SHA-256) ----------
  {
    const crypto = require('crypto'), fs = require('fs'), path = require('path');
    const sha = b => crypto.createHash('sha256').update(b).digest('hex');
    const repoRoot = ['/workspace/virtual-sound-lab', path.resolve(__dirname, '..')].find(d => fs.existsSync(path.join(d, 'therapeutics')));
    const repoFiles = repoRoot ? require('child_process').execSync('git -C ' + repoRoot + ' ls-files --cached --others --exclude-standard', { encoding: 'utf8' }).split('\n').filter(Boolean) : [];
    const clip3 = p => p.evaluate(() => {
      const bad = []; const vw = document.documentElement.clientWidth;
      for (const el of document.querySelectorAll('main *')) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || el.closest('.nav') || el.classList.contains('visually-hidden')) continue;
        const b = el.getBoundingClientRect();
        if (b.width === 0 && b.height === 0) continue;
        if (b.right > vw + 1 || b.left < -1) bad.push('offscreen:' + el.tagName + (el.id ? '#' + el.id : ''));
        if ((el.tagName === 'BUTTON' || el.tagName === 'LABEL' || el.tagName === 'OUTPUT') && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) && cs.overflow !== 'visible') bad.push('clipped:' + (el.textContent || '').trim().slice(0, 30));
      }
      return { over: document.documentElement.scrollWidth - vw, bad };
    });
    const anchorsOk = async (p, ids) => {
      const res = []; let bad = 0;
      for (const a of ids) {
        await p.evaluate(() => window.scrollTo(0, 0));
        await p.click('.nav a[href="#' + a + '"]');
        await p.waitForTimeout(1000);
        const st = await p.evaluate(id => { const s = document.getElementById(id).getBoundingClientRect(); const n = document.querySelector('.nav').getBoundingClientRect(); return { hash: location.hash, top: Math.round(s.top), bottom: Math.round(s.bottom), nb: Math.round(n.bottom), vh: innerHeight }; }, a);
        res.push(a + st.hash + '@' + st.top);
        if (!(st.hash === '#' + a && st.bottom > st.nb && st.top < st.vh && st.top >= st.nb - 1)) bad++;
      }
      return { ok: bad === 0, detail: res.join(' ') };
    };
    const linksOk = async (p, base, need) => {
      const rel = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => !h.startsWith('#') && !/^https?:/.test(h)))]);
      const codes = [];
      for (const h of rel) codes.push(h + '=' + (await p.request.get(new URL(h, base).href)).status());
      return { ok: need.every(h => rel.includes(h)) && codes.every(x => x.endsWith('=200')), detail: codes.join(' ') };
    };
    const VPS = [['mobile 360', { width: 360, height: 780 }, true], ['mobile 390', { width: 390, height: 800 }, true], ['desktop 1280', { width: 1280, height: 800 }, false]];
    const posterInfo = p => p.evaluate(() => { const i = document.querySelector('img.poster'); const b = i.getBoundingClientRect(); const bg = [...document.querySelectorAll('*')].filter(e => /url\(/.test(getComputedStyle(e).backgroundImage)).length; return { imgs: document.querySelectorAll('img').length, pictures: document.querySelectorAll('picture').length, bg, nw: i.naturalWidth, w: b.width, h: b.height, top: b.top, prev: i.previousElementSibling.className }; });
    const integrity = async (G, S, htmlSha, pngSha, slug) => {
      const h = Buffer.from(await (await fetch(BASE + S + '?v=' + Date.now())).arrayBuffer());
      const pr = await fetch(BASE + S + 'assets/poster.png?v=' + Date.now());
      const png = Buffer.from(await pr.arrayBuffer());
      rec(G, 'deployed index.html byte-identical to supplied file (SHA-256)', sha(h) === htmlSha, sha(h).slice(0, 16));
      rec(G, 'deployed assets/poster.png byte-identical to supplied poster (SHA-256)', pr.status === 200 && sha(png) === pngSha, pr.status + ' · ' + sha(png).slice(0, 16) + ' · ' + png.length + ' bytes');
      const hs = h.toString('utf8');
      rec(G, 'poster is the supplied <img class="poster" src="assets/poster.png"> exactly once, not embedded', (hs.match(/<img\b/g) || []).length === 1 && hs.includes('<img class="poster" src="assets/poster.png"') && !hs.includes('data:image'));
      if (repoRoot) {
        const copies = repoFiles.filter(f => { try { const b = fs.readFileSync(path.join(repoRoot, f)); return b.length === png.length && sha(b) === sha(png); } catch (e) { return false; } });
        const arch = repoFiles.filter(f => f.startsWith('source/') && new RegExp(slug.slice(0, 2) === '03' ? 'e04-03|e04-batch-1' : 'e04-04|e04-batch-2', 'i').test(f));
        rec(G, 'poster stored only once in the repo (' + S + 'assets/poster.png), no archive under source/', copies.length === 1 && copies[0] === S + 'assets/poster.png' && arch.length === 0, 'copies: ' + copies.join(', ') + (arch.length ? ' · archives: ' + arch.join(', ') : ''));
      }
    };

    // ===== E04.03 =====
    {
      const G = 'E04.03', S = 'therapeutics/sections/03-frequency-and-vibrational-therapeutics/';
      await integrity(G, S, '22852a195bc2ce1507895410f2ac6f01b030cbc05c9bc4e856ed49adeedad86e', 'b394206bf7b73a1a3c0776df76ef22656eeadbe74687142391fefff56a17ea7d', '03');
      for (const [vpName, vp, mob] of VPS) {
        const ctx = await browser.newContext(mob ? { viewport: vp, hasTouch: true, isMobile: true } : { viewport: vp });
        const p = await ctx.newPage();
        const perrs = [];
        p.on('pageerror', e => perrs.push(e.message));
        p.on('console', m => { if (m.type() === 'error') perrs.push(m.text()); });
        const r = await p.goto(BASE + S, { waitUntil: 'load' });
        const info = await posterInfo(p);
        let c = await clip3(p);
        rec(G, vpName + ': opens, exactly one image (poster at top), loaded, 3:2, no overflow/clipping', r.status() === 200 && info.imgs === 1 && info.pictures === 0 && info.bg === 0 && info.nw === 1536 && info.top < 120 && info.prev === 'visually-hidden' && Math.abs(info.w / info.h - 1.5) < 0.01 && c.over <= 0 && c.bad.length === 0, JSON.stringify({ imgs: info.imgs, nw: info.nw, top: Math.round(info.top), ratio: (info.w / info.h).toFixed(4), over: c.over, bad: c.bad }));
        if (vp.width === 390 && process.env.SHOTS === '1') { await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300); await p.screenshot({ path: '/workspace/vsl-e04-03-mobile.png' }); }
        const an = await anchorsOk(p, ['frequency', 'gamma', 'resonance', 'cymatics', 'vibration', 'evidence']);
        rec(G, vpName + ': six topic anchors work', an.ok, an.detail);
        const w = () => p.evaluate(() => ({ mode: [...document.querySelectorAll('[data-wave]')].find(b => b.getAttribute('aria-pressed') === 'true').dataset.wave, c: document.getElementById('carrier').value, d: document.getElementById('delta').value, v: document.getElementById('waveValue').textContent, img: document.getElementById('waveCanvas').toDataURL(), win: document.getElementById('windowMs').value, legend: document.getElementById('waveLegend').textContent }));
        const modes = [];
        for (const m of ['pure', 'am', 'binaural']) { await p.click('[data-wave="' + m + '"]'); modes.push(await w()); }
        rec(G, vpName + ': three wave modes switch', modes.map(x => x.mode).join() === 'pure,am,binaural' && new Set(modes.map(x => x.img)).size === 3, modes.map(x => x.mode + ':' + x.v).join(' | '));
        await p.click('[data-preset="pure"]'); const pp = await w();
        await p.click('[data-preset="am"]'); const pa = await w();
        await p.click('[data-preset="binaural"]'); const pb = await w();
        rec(G, vpName + ': presets: 40 Hz tone period 25 ms; AM 400 Hz carrier / 40 Hz modulation; binaural 400/440 difference 40 Hz with separate traces', /Period 25\.00 ms/.test(pp.v) && pa.c === '400' && /400 Hz carrier · 40 Hz modulation/.test(pa.v) && /400 Hz \/ 440 Hz · difference 40 Hz/.test(pb.v) && /separate signal/.test(pb.legend), [pp.v, pa.v, pb.v].join(' | '));
        const s0 = await w();
        await p.locator('#carrier').fill('300'); await p.locator('#carrier').dispatchEvent('input'); const s1 = await w();
        await p.locator('#delta').fill('20'); await p.locator('#delta').dispatchEvent('input'); const s2 = await w();
        await p.locator('#windowMs').fill('50'); await p.locator('#windowMs').dispatchEvent('input'); const s3 = await w();
        rec(G, vpName + ': signal sliders redraw', s1.img !== s0.img && s2.img !== s1.img && s3.img !== s2.img && s3.win === '50');
        const ch = [], dl = [];
        for (const k of ['sound', 'neural', 'outcome']) { await p.click('[data-chain="' + k + '"]'); ch.push(await p.evaluate(() => document.getElementById('chainTitle').textContent + '|' + document.getElementById('chainText').textContent)); }
        for (const k of ['air', 'contact', 'ultrasound']) { await p.click('[data-delivery="' + k + '"]'); dl.push(await p.evaluate(() => document.getElementById('delTitle').textContent + '|' + document.getElementById('delText').textContent)); }
        rec(G, vpName + ': evidence selections (chain ×3, delivery ×3) change text', new Set(ch).size === 3 && new Set(dl).size === 3, ch.length + '+' + dl.length);
        const rs = () => p.evaluate(() => ({ z: document.getElementById('damping').value, r: document.getElementById('drive').value, s: document.getElementById('resSummary').textContent, img: document.getElementById('resCanvas').toDataURL() }));
        const r0 = await rs();
        await p.locator('#drive').fill('1.5'); await p.locator('#drive').dispatchEvent('input'); const r1 = await rs();
        await p.locator('#damping').fill('0.5'); await p.locator('#damping').dispatchEvent('input'); const r2 = await rs();
        await p.click('#resetRes'); const r3 = await rs();
        rec(G, vpName + ': resonance r=1, ζ=.15 gives 3.33×; sliders redraw; reset works', /magnification = 3\.33 ×/.test(r0.s) && r1.img !== r0.img && r2.img !== r1.img && r3.z === '0.15' && Number(r3.r) === 1 && r3.img === r0.img, r0.s);
        const ms = () => p.evaluate(() => ({ s: document.getElementById('memSummary').textContent, img: document.getElementById('memCanvas').toDataURL() }));
        await p.locator('#modeX').fill('2'); await p.locator('#modeX').dispatchEvent('input');
        await p.locator('#modeY').fill('3'); await p.locator('#modeY').dispatchEvent('input');
        await p.click('[data-mem="nodes"]'); const m0 = await ms();
        await p.locator('#modeX').fill('4'); await p.locator('#modeX').dispatchEvent('input'); const m1 = await ms();
        await p.locator('#modeX').fill('2'); await p.locator('#modeX').dispatchEvent('input');
        await p.click('[data-mem="signed"]'); const m2 = await ms();
        await p.click('[data-mem="nodes"]'); const m3 = await ms();
        rec(G, vpName + ': membrane (2,3): 1 vertical + 2 horizontal interior nodal lines, ratio 2.55; controls redraw; signed/nodal switch', /^1 interior vertical nodal lines · 2 interior horizontal nodal lines · relative modal frequency 2\.55/.test(m0.s) && m1.img !== m0.img && m2.img !== m0.img && m3.img === m0.img, m0.s);
        const qs = p.locator('.question'); const nq = await qs.count(); const fb = [];
        for (let i = 0; i < nq; i++) {
          const ok = await qs.nth(i).getAttribute('data-correct');
          await qs.nth(i).locator('button[data-choice="' + ok + '"]').click(); fb.push(await qs.nth(i).locator('.feedback').textContent());
          await qs.nth(i).locator('button[data-choice="' + (ok === 'yes' ? 'no' : 'yes') + '"]').click(); fb.push(await qs.nth(i).locator('.feedback').textContent());
        }
        await p.click('#resetClaims');
        const cleared = await p.evaluate(() => [...document.querySelectorAll('.question .feedback')].every(f => f.textContent === ''));
        rec(G, vpName + ': challenge feedback and reset', nq === 3 && fb.every((f, i) => i % 2 === 0 ? f.startsWith('Yes.') : f.startsWith('Not quite.')) && cleared, nq + ' questions');
        c = await clip3(p);
        rec(G, vpName + ': after interactions no overflow/clipping', c.over <= 0 && c.bad.length === 0, 'overflow ' + c.over + ' ' + c.bad.join(','));
        const lk = await linksOk(p, BASE + S, ['../../index.html', '../../E04-auditory-therapeutics-research.html', '../02-music-as-medicine/index.html', '../04-human-voice/index.html']);
        rec(G, vpName + ': previous/next, shared research and entrance links resolve', lk.ok, lk.detail);
        rec(G, vpName + ': no JavaScript runtime errors', perrs.length === 0, perrs.join(' | ') || 'none');
        await ctx.close();
      }
    }

    // ===== E04.04 =====
    {
      const G = 'E04.04', S = 'therapeutics/sections/04-human-voice/';
      await integrity(G, S, '9f880df888b4e1e4f576a0fe0bb89e8e5ddca470e2c864570dcf62a428b0f33e', 'e3d421be47a9fa0099aada5ba34f10db4d1c179dc7d088ce893e75d61a92d266', '04');
      const hs4 = await (await fetch(BASE + S + '?v=' + Date.now())).text();
      const risky = ['MediaRecorder', 'destination', 'localStorage', 'sessionStorage', 'indexedDB', 'fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket'].filter(k => hs4.includes(k));
      const conns = [...hs4.matchAll(/\.connect\(([^)]*)\)/g)].map(m => m[1]);
      rec(G, 'code inspection: microphone connects only to the analyser; no recording, playback output, network or persistence APIs', risky.length === 0 && conns.length === 1 && conns[0] === 'analyser', 'risky: ' + (risky.join(', ') || 'none') + ' · connect: ' + conns.join(', '));
      for (const [vpName, vp, mob] of VPS) {
        const ctx = await browser.newContext(mob ? { viewport: vp, hasTouch: true, isMobile: true } : { viewport: vp });
        const p = await ctx.newPage();
        const perrs = [];
        p.on('pageerror', e => perrs.push(e.message));
        p.on('console', m => { if (m.type() === 'error') perrs.push(m.text()); });
        await p.addInitScript(() => { window.__gum = 0; const md = navigator.mediaDevices; if (md && md.getUserMedia) { const g = md.getUserMedia.bind(md); md.getUserMedia = (...a) => { window.__gum++; return g(...a); }; } });
        const r = await p.goto(BASE + S, { waitUntil: 'load' });
        const info = await posterInfo(p);
        let c = await clip3(p);
        rec(G, vpName + ': opens, exactly one image (poster at top), loaded, 3:2, no overflow/clipping', r.status() === 200 && info.imgs === 1 && info.pictures === 0 && info.bg === 0 && info.nw === 1536 && info.top < 120 && info.prev === 'visually-hidden' && Math.abs(info.w / info.h - 1.5) < 0.01 && c.over <= 0 && c.bad.length === 0, JSON.stringify({ imgs: info.imgs, nw: info.nw, top: Math.round(info.top), ratio: (info.w / info.h).toFixed(4), over: c.over, bad: c.bad }));
        const mic0 = await p.evaluate(() => ({ gum: window.__gum, status: document.getElementById('micStatus').textContent }));
        rec(G, vpName + ': microphone initially off, no permission request on load', mic0.gum === 0 && /Microphone off/.test(mic0.status), mic0.status);
        if (vp.width === 390 && process.env.SHOTS === '1') { await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300); await p.screenshot({ path: '/workspace/vsl-e04-04-mobile.png' }); }
        const an = await anchorsOk(p, ['production', 'microphone', 'humming', 'breathing', 'chanting', 'evidence']);
        rec(G, vpName + ': six topic anchors work', an.ok, an.detail);
        const hs = () => p.evaluate(() => ({ p: document.getElementById('pitchOut').textContent, s: document.getElementById('harmSummary').textContent, img: document.getElementById('harmCanvas').toDataURL(), shape: [...document.querySelectorAll('[data-shape]')].find(b => b.getAttribute('aria-pressed') === 'true').dataset.shape }));
        const h0 = await hs();
        await p.locator('#pitch').fill('300'); await p.locator('#pitch').dispatchEvent('input'); const h1 = await hs();
        const shapes = [];
        for (const s of ['neutral', 'ah', 'ee', 'mm']) { await p.click('[data-shape="' + s + '"]'); shapes.push((await hs()).img); }
        await p.click('[data-shape="ah"]'); await p.click('#resetHarm'); const h2 = await hs();
        rec(G, vpName + ': harmonic model 140 Hz → 21 harmonics ≤3 kHz, 300 Hz → 10; four shapes update chart; reset → neutral/140 Hz', /21 harmonic lines/.test(h0.s) && /10 harmonic lines/.test(h1.s) && h1.img !== h0.img && new Set(shapes).size === 4 && h2.p === '140 Hz' && h2.shape === 'neutral' && h2.img === h0.img, h0.s.slice(0, 70));
        const no = [];
        for (const k of ['measured', 'mechanism', 'limit']) { await p.click('[data-no="' + k + '"]'); no.push(await p.evaluate(() => document.getElementById('noTitle').textContent + '|' + document.getElementById('noText').textContent)); }
        rec(G, vpName + ': NO evidence tabs change text', new Set(no).size === 3, no.map(x => x.split('|')[0]).join(' | '));
        const bs = () => p.evaluate(() => ({ s: document.getElementById('breathSummary').textContent, i: document.getElementById('inTime').value, o: document.getElementById('outTime').value, img: document.getElementById('breathCanvas').toDataURL() }));
        const b0 = await bs();
        await p.locator('#inTime').fill('3'); await p.locator('#inTime').dispatchEvent('input'); const b1 = await bs();
        await p.click('#resetBreath'); const b2 = await bs();
        rec(G, vpName + ': breath model 2+4 = 6 s, 67% voiced; redraw; reset; not guided exercise', /lasts 6\.0 seconds; 67%/.test(b0.s) && b1.img !== b0.img && b2.img === b0.img && /not a recommendation/.test(b0.s), b0.s);
        const pr = [];
        for (const k of ['hum', 'sing', 'chant', 'tone', 'group', 'silent']) { await p.click('[data-practice="' + k + '"]'); pr.push(await p.evaluate(() => document.getElementById('practiceTitle').textContent + '|' + document.getElementById('practiceText').textContent)); }
        rec(G, vpName + ': six practice choices change text', new Set(pr).size === 6, pr.map(x => x.split('|')[0]).join(' | '));
        const ob = () => p.evaluate(() => ({ h: document.getElementById('humChange').textContent, r: document.getElementById('restChange').textContent, s: document.getElementById('obsSummary').textContent }));
        await p.selectOption('#condition', 'hum');
        await p.locator('#beforeCalm').fill('4'); await p.locator('#beforeCalm').dispatchEvent('input');
        await p.locator('#afterCalm').fill('7'); await p.locator('#afterCalm').dispatchEvent('input');
        await p.click('#saveObs');
        await p.selectOption('#condition', 'rest');
        await p.locator('#beforeCalm').fill('6'); await p.locator('#beforeCalm').dispatchEvent('input');
        await p.locator('#afterCalm').fill('5'); await p.locator('#afterCalm').dispatchEvent('input');
        await p.click('#saveObs'); const o2 = await ob();
        await p.click('#clearObs'); const o3 = await ob();
        const store = await p.evaluate(() => localStorage.length + sessionStorage.length);
        rec(G, vpName + ': worksheet records two conditions, signed changes (+3, -1), comparison (+4); clear; nothing persisted', o2.h === '+3' && o2.r === '-1' && /Humming minus rest change = \+4/.test(o2.s) && o3.h === '—' && o3.r === '—' && store === 0, JSON.stringify(o2));
        c = await clip3(p);
        rec(G, vpName + ': after interactions no overflow/clipping', c.over <= 0 && c.bad.length === 0, 'overflow ' + c.over + ' ' + c.bad.join(','));
        const lk = await linksOk(p, BASE + S, ['../../index.html', '../../E04-auditory-therapeutics-research.html', '../03-frequency-and-vibrational-therapeutics/index.html', '../05-sound-sleep-and-restoration/index.html']);
        rec(G, vpName + ': previous/next, shared research and entrance links resolve', lk.ok, lk.detail);
        rec(G, vpName + ': no JavaScript runtime errors', perrs.length === 0, perrs.join(' | ') || 'none');
        await ctx.close();
      }
    }
  }

  // ---------- E04.05, E04.06 and E04.07 (published sections; posters embedded in the supplied HTML, checked by recorded SHA-256) ----------
  {
    const crypto = require('crypto'), fs = require('fs'), path = require('path');
    const sha = b => crypto.createHash('sha256').update(b).digest('hex');
    const repoRoot = ['/workspace/virtual-sound-lab', path.resolve(__dirname, '..')].find(d => fs.existsSync(path.join(d, 'therapeutics')));
    const repoFiles = repoRoot ? require('child_process').execSync('git -C ' + repoRoot + ' ls-files --cached --others --exclude-standard', { encoding: 'utf8' }).split('\n').filter(Boolean) : [];
    const setRange = (p, id, v) => p.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, [id, v]);
    const T = (p, id) => p.evaluate(id => (document.getElementById(id) || {}).textContent, id);
    const clip5 = p => p.evaluate(() => {
      const bad = []; const vw = document.documentElement.clientWidth;
      for (const el of document.querySelectorAll('main *')) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || el.closest('.nav') || el.classList.contains('visually-hidden')) continue;
        const b = el.getBoundingClientRect();
        if (b.width === 0 && b.height === 0) continue;
        if (b.right > vw + 1 || b.left < -1) bad.push('offscreen:' + el.tagName + (el.id ? '#' + el.id : ''));
        if ((el.tagName === 'BUTTON' || el.tagName === 'LABEL' || el.tagName === 'OUTPUT') && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) && cs.overflow !== 'visible') bad.push('clipped:' + (el.textContent || '').trim().slice(0, 30));
      }
      return { over: document.documentElement.scrollWidth - vw, bad };
    });
    const anchors5 = async (p, ids) => {
      const res = []; let bad = 0;
      for (const a of ids) {
        await p.evaluate(() => window.scrollTo(0, 0));
        await p.click('.nav a[href="#' + a + '"]');
        await p.waitForTimeout(1000);
        const st = await p.evaluate(id => { const s = document.getElementById(id).getBoundingClientRect(); const n = document.querySelector('.nav').getBoundingClientRect(); return { hash: location.hash, top: Math.round(s.top), bottom: Math.round(s.bottom), nb: Math.round(n.bottom), vh: innerHeight }; }, a);
        res.push(a + st.hash + '@' + st.top);
        if (!(st.hash === '#' + a && st.bottom > st.nb && st.top < st.vh && st.top >= st.nb - 1)) bad++;
      }
      return { ok: bad === 0, detail: res.join(' ') };
    };
    const SEC = {
      '05': ['05-sound-sleep-and-restoration', '876568bc3315711da0bf3ab29d0ad32120d90ccf3c4be53f2a50838356abab19', 'f3a6d0f95c158b7fa9fa0c49bcd3bf4c6fcba61825697b4080900288b392a873', ['sleep', 'music', 'noise', 'masking', 'clinical', 'diary'], ['../../index.html', '../../E04-auditory-therapeutics-research.html', '../04-human-voice/index.html', '../06-traditional-and-cross-cultural-sound-healing/index.html']],
      '06': ['06-traditional-and-cross-cultural-sound-healing', 'ac27eeb569d4cff743a7c17b246dfc3f0f3d7dc1bcd06639ecff7783a5f683d0', '200dc8afa6bfc6e0df4adfabe6cb7702be28d2b8543f14f7696f3bd60a158bac', ['atlas', 'elements', 'rhythm', 'research', 'respect', 'reflection'], ['../../index.html', '../../E04-auditory-therapeutics-research.html', '../05-sound-sleep-and-restoration/index.html', '../07-personalized-sound-therapeutics/index.html']],
      '07': ['07-personalized-sound-therapeutics', 'fdfb1f4a6a6f5b08de17954dcc37465d9ce27a2c5c2d64449ea74ab144f77cd3', 'a227ef5b6a835dcd816012be5c532241b5d10527276ab3c3c358217817b9220a', ['individual', 'acoustic', 'measure', 'pair', 'analysis', 'evidence'], ['../../index.html', '../../E04-auditory-therapeutics-research.html', '../06-traditional-and-cross-cultural-sound-healing/index.html', '../../../musical-affinity/index.html']],
    };
    for (const [num, [slug, hsha, psha, anchors, need]] of Object.entries(SEC)) {
      const G = 'E04.' + num, S = 'therapeutics/sections/' + slug + '/';
      const h = Buffer.from(await (await fetch(BASE + S + '?v=' + Date.now())).arrayBuffer());
      const hs = h.toString('utf8');
      rec(G, 'deployed index.html matches recorded SHA-256' + (num === '07' ? ' (supplied file plus the E03 link)' : ' (supplied file, verbatim)'), sha(h) === hsha, sha(h).slice(0, 16));
      const imgs = hs.match(/<img\b[^>]*>/g) || [];
      const emb = (hs.match(/base64,([A-Za-z0-9+/=]+)/) || [])[1];
      const png = emb ? Buffer.from(emb, 'base64') : Buffer.alloc(0);
      rec(G, 'poster is the supplied embedded <img class="poster"> exactly once; embedded PNG matches the supplied poster', imgs.length === 1 && /<img class="poster" src="data:image\/png;base64,/.test(imgs[0]) && sha(png) === psha, imgs.length + ' img · ' + sha(png).slice(0, 16));
      if (repoRoot) {
        const copies = repoFiles.filter(f => { try { const b = fs.readFileSync(path.join(repoRoot, f)); return b.length === png.length && sha(b) === psha; } catch (e) { return false; } });
        const embeddedIn = repoFiles.filter(f => /\.html?$/.test(f) && fs.readFileSync(path.join(repoRoot, f), 'utf8').includes(emb.slice(0, 2000)));
        const sep = repoFiles.filter(f => f.startsWith(S));
        const arch = repoFiles.filter(f => f.startsWith('source/') && new RegExp('e04-0' + num + '|e04-final', 'i').test(f));
        rec(G, 'poster stored only once (embedded in ' + S + 'index.html); no separate poster file, no archive under source/', copies.length === 0 && embeddedIn.length === 1 && embeddedIn[0] === S + 'index.html' && sep.length === 1 && arch.length === 0, 'separate copies: ' + (copies.join(', ') || 'none') + ' · embedded in: ' + embeddedIn.join(', ') + ' · files in section: ' + sep.join(', ') + (arch.length ? ' · archives: ' + arch.join(', ') : ''));
      }
      if (num === '07') rec(G, 'E03 mention in the E03↔E04 topic links to musical-affinity/ (only integration change)', hs.includes('<p><a href="../../../musical-affinity/index.html">E03</a> analyzes the acoustic characteristics of recordings.') && (hs.match(/musical-affinity/g) || []).length === 1);
      for (const [vpName, vp, mob] of [['mobile 360', { width: 360, height: 780 }, true], ['mobile 390', { width: 390, height: 800 }, true], ['desktop 1280', { width: 1280, height: 800 }, false]]) {
        const ctx = await browser.newContext(mob ? { viewport: vp, hasTouch: true, isMobile: true } : { viewport: vp });
        const p = await ctx.newPage();
        const perrs = [], reqs = [];
        p.on('pageerror', e => perrs.push(e.message));
        p.on('console', m => { if (m.type() === 'error') perrs.push(m.text()); });
        p.on('request', r => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith('blob:') && !u.startsWith('data:')) reqs.push(u); });
        const r = await p.goto(BASE + S, { waitUntil: 'load' });
        const info = await p.evaluate(() => { const i = document.querySelector('img.poster'); const b = i.getBoundingClientRect(); return { imgs: document.querySelectorAll('img').length, nw: i.naturalWidth, w: b.width, h: b.height, top: b.top, prev: i.previousElementSibling.className, complete: i.complete }; });
        let c = await clip5(p);
        rec(G, vpName + ': opens, exactly one image (embedded poster at top), loaded, 3:2, no overflow/clipping', r.status() === 200 && info.imgs === 1 && info.complete && info.nw === 1536 && info.top < 120 && info.prev === 'visually-hidden' && Math.abs(info.w / info.h - 1.5) < 0.01 && c.over <= 0 && c.bad.length === 0, JSON.stringify({ imgs: info.imgs, nw: info.nw, top: Math.round(info.top), ratio: (info.w / info.h).toFixed(4), over: c.over, bad: c.bad }));
        const an = await anchors5(p, anchors);
        rec(G, vpName + ': six topic anchors work', an.ok, an.detail);
        if (num === '05') {
          const st = [];
          for (const s of ['W', 'N1', 'N3', 'REM']) { await p.click('[data-stage="' + s + '"]'); st.push(await T(p, 'stageSummary')); }
          rec(G, vpName + ': hypnogram stage selection updates minutes/percentages', new Set(st).size === 4 && st.every(t => /\d+ minutes · \d+%/.test(t)), st.join(' | '));
          const nz = [];
          for (const n of ['white', 'pink', 'brown']) { await p.click('[data-noise="' + n + '"]'); nz.push(await T(p, 'noiseSummary')); }
          rec(G, vpName + ': noise spectrum switches white/pink/brown (0, −10, −20 dB/decade)', /White noise · flat/.test(nz[0]) && /-10 dB relative at 1 kHz/.test(nz[1]) && /-20 dB relative at 1 kHz/.test(nz[2]), nz.join(' | '));
          const m0 = { b: await T(p, 'baseOut'), c: await T(p, 'contrastOut'), m: await T(p, 'maskerOut') };
          await setRange(p, 'masker', 50);
          const m1 = { b: await T(p, 'baseOut'), c: await T(p, 'contrastOut') };
          await p.click('#resetMask');
          const m3 = { b: await T(p, 'baseOut'), c: await T(p, 'contrastOut'), m: await T(p, 'maskerOut') };
          rec(G, vpName + ': masking: added background raises total level, lowers event contrast; 0 = off; reset', m0.m === 'Off' && parseFloat(m1.b) > parseFloat(m0.b) && parseFloat(m1.c) < parseFloat(m0.c) && m3.m === 'Off' && m3.b === m0.b && m3.c === m0.c, JSON.stringify({ m0, m1, m3 }));
          const ap = [];
          for (const a of ['music', 'continuous', 'closed']) { await p.click('[data-approach="' + a + '"]'); ap.push(await T(p, 'approachTitle')); }
          await p.selectOption('#sleepCondition', 'quiet'); await setRange(p, 'quality', 4); await p.click('#addNight');
          await p.selectOption('#sleepCondition', 'quiet'); await setRange(p, 'quality', 6); await p.click('#addNight');
          await p.selectOption('#sleepCondition', 'audio'); await setRange(p, 'quality', 8); await p.click('#addNight');
          const dd = { q: await T(p, 'quietQuality'), a: await T(p, 'audioQuality'), s: await T(p, 'diarySummary') };
          await p.click('#clearNights');
          const dc = await T(p, 'quietQuality');
          rec(G, vpName + ': study selectors; diary means (quiet 5.0, listening 8.0, difference 3.0) and clear', new Set(ap).size === 3 && dd.q.startsWith('5.0') && dd.a.startsWith('8.0') && /3\.0 points/.test(dd.s) && dc === '—', JSON.stringify({ ap, dd, dc }));
        }
        if (num === '06') {
          const tr = [];
          for (const k of ['raga', 'mantra', 'sufi', 'tibetan', 'duduk', 'lakota']) { await p.click('[data-trad="' + k + '"]'); tr.push((await T(p, 'tradTitle')) + ' → ' + (await p.getAttribute('#tradLink', 'href'))); }
          rec(G, vpName + ': six atlas selections update text and source link', new Set(tr).size === 6 && tr.every(x => / → https:\/\//.test(x)), tr.join(' | '));
          const cc = [];
          for (const k of ['sound', 'breath', 'attention', 'movement', 'community', 'meaning']) { await p.click('[data-concept="' + k + '"]'); cc.push(await T(p, 'conceptTitle')); }
          const ee = [];
          for (const k of ['public', 'licensed', 'ceremony', 'own']) { await p.click('[data-ethic="' + k + '"]'); ee.push(await T(p, 'ethicTitle')); }
          const rr = [];
          for (const k of ['memory', 'community', 'attention', 'sound']) { await p.click('[data-reflect="' + k + '"]'); rr.push(await T(p, 'reflectionText')); }
          rec(G, vpName + ': conceptual network, resource-permission choices and reflection texts respond', new Set(cc).size === 6 && new Set(ee).size === 4 && new Set(rr).size === 4, cc.length + '/' + ee.length + '/' + rr.length);
          const c0 = await T(p, 'cycleSummary');
          await p.click('#cycleRing button >> nth=2');
          const c1 = await T(p, 'cycleSummary');
          await setRange(p, 'cycleLength', 12); await setRange(p, 'cycleTempo', 60);
          const c2 = await T(p, 'cycleSummary');
          await p.click('#resetCycle');
          const c3 = await T(p, 'cycleSummary');
          rec(G, vpName + ': cycle: 8 events at 120/min = 4.00 s; accent toggle; length/rate change; reset', /8 events · 2 accents · cycle duration 4\.00 seconds/.test(c0) && /3 accents/.test(c1) && /12 events · 3 accents · cycle duration 12\.00 seconds/.test(c2) && c3 === c0, [c0, c1, c2, c3].join(' | '));
          const cur = () => p.evaluate(() => [...document.getElementById('cycleRing').children].findIndex(b => b.classList.contains('current')));
          await p.click('#runCycle'); const a1 = await cur(); await p.waitForTimeout(1200); const a2 = await cur();
          await p.click('#runCycle'); const a3 = await cur();
          await p.click('#runCycle'); await p.waitForTimeout(600);
          await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
          const h1 = await cur();
          await p.evaluate(() => { delete document.hidden; });
          rec(G, vpName + ': trace runs, Stop stops it, hidden tab stops it', a1 === 0 && a2 !== a1 && a3 === -1 && h1 === -1, JSON.stringify({ a1, a2, a3, h1 }));
          const f0 = await T(p, 'factorSummary');
          for (const k of ['setting', 'attention', 'breath', 'social', 'preference']) await p.check('[data-factor="' + k + '"]');
          const f2 = await T(p, 'factorSummary');
          rec(G, vpName + ': research checklist lists remaining unmatched dimensions, no percentage or score', /Remaining unmatched dimensions: Setting/.test(f0) && /All listed dimensions considered/.test(f2) && !/%/.test(f0 + f2), f0 + ' | ' + f2);
        }
        if (num === '07') {
          const recS = async (before, after, dur, desc) => {
            await setRange(p, 'before', before); await setRange(p, 'after', after);
            await p.fill('#duration', dur === null ? '' : String(dur));
            if (desc && !(await p.isHidden('#musicFields'))) for (const [k, v] of Object.entries(desc)) await p.fill('#' + k, String(v));
            await p.click('#recordSession');
          };
          const pair = async (m, q) => { await p.click('#startPair'); const tm = /music/i.test(await T(p, 'sessionTitle')); await recS(...(tm ? m : q)); await recS(...(tm ? q : m)); };
          await p.fill('#recording', '=EVIL()');
          await p.click('#startPair');
          const st1 = await T(p, 'pairStatus');
          const locked = (await p.isDisabled('#goal')) && (await p.isDisabled('#recording'));
          await p.fill('#duration', ''); await p.click('#recordSession'); const e1 = await T(p, 'entryError');
          await p.click('#cancelPair');
          const canc = await T(p, 'pairStatus');
          rec(G, vpName + ': start shows a condition; outcome locked during study; missing duration rejected; cancel incomplete pair', /session 1 of 2 · (preferred music|quiet rest)/.test(st1) && locked && /duration/i.test(e1) && /No active pair/.test(canc), JSON.stringify({ st1, locked, e1, canc }));
          await pair([4, 7, 12, { pref: 8, familiarity: 7, tempo: 60, centroid: 1500 }], [5, 6, 12]);
          const r1 = { mm: await T(p, 'musicMean'), rm: await T(p, 'restMean'), pm: await T(p, 'pairMean'), n: await T(p, 'pairCount'), gl: await p.isDisabled('#goal') };
          rec(G, vpName + ': paired difference = (music after−before) − (quiet after−before) = +2.0; means match; outcome stays locked after completion', r1.mm === '+3.0' && r1.rm === '+1.0' && r1.pm === '+2.0' && r1.n === '1' && r1.gl, r1);
          await pair([3, 5, 10, { pref: 5, tempo: 80 }], [5, 5, 10]);
          await pair([6, 6, 10, { pref: 3, familiarity: 2 }], [4, 6, 10]);
          await pair([2, 6, 10, { pref: 9, familiarity: 8, tempo: 100 }], [5, 5, 10]);
          const r4 = { mm: await T(p, 'musicMean'), rm: await T(p, 'restMean'), pm: await T(p, 'pairMean'), n: await T(p, 'pairCount') };
          const corr = {};
          for (const k of ['pref', 'familiarity']) { await p.selectOption('#featureSelect', k); corr[k] = await T(p, 'correlationResult'); }
          rec(G, vpName + ': four pairs: chart means music +2.3, quiet +0.8, difference +1.5; Pearson only with ≥4 valid pairs', r4.n === '4' && r4.mm === '+2.3' && r4.rm === '+0.8' && r4.pm === '+1.5' && /Valid pairs: 4/.test(corr.pref) && /Pearson r = /.test(corr.pref) && /Valid pairs: 3/.test(corr.familiarity) && /unavailable/.test(corr.familiarity), JSON.stringify({ r4, corr }));
          const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#exportCSV')]);
          const csv = fs.readFileSync(await dl.path(), 'utf8'); const lines = csv.split('\r\n');
          rec(G, vpName + ': CSV export of completed pairs with header; recording ID guarded against formula injection; optional blanks', dl.suggestedFilename() === 'E04.07-observations.csv' && lines[0] === 'pair,recording_id,outcome,order,music_before,music_after,music_duration_min,quiet_before,quiet_after,quiet_duration_min,preference_0_10,familiarity_0_10,tempo_bpm,centroid_hz,paired_difference' && lines.length === 5 && lines[1].startsWith('1,"\'=EVIL()"') && lines[2].includes(',5,,80,,'), csv.slice(0, 400));
          await p.click('#undoPair'); const u = await T(p, 'pairCount');
          await p.click('#clearAll'); const cl = await T(p, 'pairCount');
          await pair([4, 7, 10, null], [5, 5, 10]);
          const b4 = await T(p, 'pairCount');
          const stored = await p.evaluate(() => localStorage.length + sessionStorage.length + (document.cookie ? 1 : 0));
          await p.reload({ waitUntil: 'load' });
          rec(G, vpName + ': remove last pair, clear all; reload clears in-memory observations; nothing persisted', u === '3' && cl === '0' && b4 === '1' && (await T(p, 'pairCount')) === '0' && stored === 0, JSON.stringify({ u, cl, b4, after: await T(p, 'pairCount'), stored }));
        }
        c = await clip5(p);
        rec(G, vpName + ': after interactions no overflow/clipping', c.over <= 0 && c.bad.length === 0, JSON.stringify({ over: c.over, bad: c.bad }));
        const rel = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => !h.startsWith('#') && !/^https?:/.test(h)))]);
        const codes = [];
        for (const hh of rel) codes.push(hh + '=' + (await p.request.get(new URL(hh, BASE + S).href)).status());
        rec(G, vpName + ': previous/next, shared research and entrance links resolve', need.every(x => rel.includes(x)) && codes.every(x => x.endsWith('=200')), codes.join(' '));
        const stored2 = await p.evaluate(() => localStorage.length + sessionStorage.length);
        rec(G, vpName + ': no outside network requests, no audio elements, no storage', reqs.length === 0 && stored2 === 0 && (await p.$$('audio,video')).length === 0, reqs.join(' ') || 'none');
        rec(G, vpName + ': no JavaScript runtime errors', perrs.length === 0, perrs.join(' | ') || 'none');
        await ctx.close();
      }
    }
  }

  for (const [k, v] of Object.entries(errs)) rec('Errors', k + ': zero console errors / page errors', v.length === 0, v.join(' | ') || 'none');
  await browser.close();
  // ---------- Private address removed everywhere (checked by recorded SHA-256 values; the address itself is not stored in this test) ----------
  {
    const crypto = require('crypto'), fs = require('fs'), path = require('path'), cp = require('child_process');
    const repoRoot = ['/workspace/virtual-sound-lab', path.resolve(__dirname, '..')].find(d => fs.existsSync(path.join(d, 'therapeutics')));
    const NEEDLES = [['full private address', 45, '0143f852fc9ef59c4144a9d06f880f0b164e72d77831639fa68f22083b1b4324'], ['private host label', 22, '51154b7e7f1687ca90fc892891981d46cf7079781e8265695438a0681cb6ab9b'], ['private site domain', 12, 'fc28c9825821431850e1d17d5fe734da25f56e264c9f111c15092df42e1bda58']];
    const hits = (buf) => {
      const b = Buffer.from(buf.toString('latin1').toLowerCase(), 'latin1');
      const found = [];
      for (const [name, n, h] of NEEDLES) for (let k = 0; k + n <= b.length; k++) if (crypto.createHash('sha256').update(b.subarray(k, k + n)).digest('hex') === h) { found.push(name); break; }
      return found;
    };
    const zipEntries = (buf) => { // minimal ZIP reader (stored + deflate)
      const out = []; let eocd = buf.length - 22;
      while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
      if (eocd < 0) return out;
      const count = buf.readUInt16LE(eocd + 10); let off = buf.readUInt32LE(eocd + 16);
      for (let i = 0; i < count; i++) {
        const method = buf.readUInt16LE(off + 10), csize = buf.readUInt32LE(off + 20), nlen = buf.readUInt16LE(off + 28), xlen = buf.readUInt16LE(off + 30), clen = buf.readUInt16LE(off + 32);
        const name = buf.subarray(off + 46, off + 46 + nlen).toString('utf8');
        if (off + 46 + nlen + xlen > buf.length) break;
        const lh = buf.readUInt32LE(off + 42); if (lh + 30 > buf.length || buf.readUInt32LE(lh) !== 0x04034b50) throw new Error("zip local header " + name); const start = lh + 30 + buf.readUInt16LE(lh + 26) + buf.readUInt16LE(lh + 28); const raw = buf.subarray(start, start + csize);
        let data = raw; try { data = method === 8 ? require('zlib').inflateRawSync(raw) : raw; } catch (e) { data = raw; }
        out.push([name, data]);
        off += 46 + nlen + xlen + clen;
      }
      return out;
    };
    const scanBuf = (label, buf, depth = 0) => {
      const res = hits(buf).map(h => label + ' (' + h + ')');
      if (depth < 2 && buf.length > 22 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) for (const [n, d] of zipEntries(buf)) res.push(...scanBuf(label + '!' + n, d, depth + 1));
      return res;
    };
    // live site: every deployed file reachable from the repo listing, including source/ and zips
    const files = repoRoot ? cp.execSync('git -C ' + repoRoot + ' ls-files --cached --others --exclude-standard', { encoding: 'utf8' }).split('\n').filter(Boolean) : [];
    const liveHits = [], repoHits = [];
    for (const f of files) {
      try { const r = await fetch(BASE + f.split('/').map(encodeURIComponent).join('/') + '?v=' + Date.now()); if (r.ok) liveHits.push(...scanBuf(f, Buffer.from(await r.arrayBuffer()))); } catch (e) { liveHits.push(f + ' fetch error'); }
      try { repoHits.push(...scanBuf(f, fs.readFileSync(path.join(repoRoot, f)))); } catch (e) { repoHits.push(f + " scan error: " + e.message); }
    }
    rec('Privacy', 'live site (all ' + files.length + ' deployed files, including source/ and zip archives): removed private address and its parts absent', files.length > 0 && liveHits.length === 0, liveHits.join(', ') || 'absent');
    if (repoRoot) rec('Privacy', 'repository working tree (all tracked files, including source/ and zip archives): removed private address and its parts absent', repoHits.length === 0, repoHits.join(', ') || 'absent');
  }

  const fails = results.filter(r => !r.pass);
  for (const r of results) console.log((r.pass ? 'PASS' : 'FAIL') + ' [' + r.group + '] ' + r.name + (r.detail ? ' — ' + r.detail : ''));
  console.log('TOTAL ' + results.length + ' · PASS ' + (results.length - fails.length) + ' · FAIL ' + fails.length);
  require('fs').writeFileSync(process.env.OUT || '/workspace/vsl-tests/results.json', JSON.stringify(results, null, 1));
})().catch(e => { console.error('FATAL', e); process.exit(2); });
