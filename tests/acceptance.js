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
  const forth = await page.locator('#panel-musical-affinity .forthcoming, #panel-therapeutics .forthcoming').count();
  rec('Main', 'Musical Affinity & Therapeutics marked Forthcoming', forth === 2);
  const noExpNums = await page.evaluate(() => !/E\.0[3-9]/.test(document.body.innerText));
  rec('Main', 'no experiment numbers beyond E.02', noExpNums);
  const noScholar = await page.evaluate(() => [...document.querySelectorAll('a')].every(a => !/scholar\.google|pubmed\.ncbi\.nlm\.nih\.gov\/\?term/.test(a.href)));
  rec('Main', 'no search-discovery links (Scholar / PubMed ?term=)', noScholar);
  const foot = await page.locator('footer.foot').innerText();
  rec('Main', 'footer: related links + version', /Virtual Light Panel/.test(foot) && /Human Vitality/.test(foot) && /Bio/.test(foot) && /GitHub/.test(foot) && /Virtual Sound Laboratory · v0\.1\.0/.test(foot), foot.replace(/\s+/g, ' '));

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
    for (const f of ['hearing-assessment.html', 'dual-frequency-lab.html']) {
      await p.goto(BASE + f, { waitUntil: 'load' }); await p.waitForTimeout(100);
      const o = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (o > 0) over.push(f + ':' + o);
    }
    rec('Responsive', name + ': no horizontal overflow (4 tabs + E.01 + E.02)', over.length === 0, over.join(' ') || '0 px');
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
  rec('Return nav', 'Entrainment → E.02 link opens v0.1', /dual-frequency-lab\.html$/.test(pr.url()) && /v0\.1/.test(await pr.locator('h1').innerText()));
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
  rec('E.02', 'no visible single-tone generator', await p5.locator('#singleMode').isHidden() && await p5.locator('#dualMode').isVisible());
  rec('E.02', 'default playback volume 10%', await p5.inputValue('#dv') === '10');
  const m0 = await p5.textContent('#metrics');
  rec('E.02', 'beat & mean for 400/410', /beat frequency: 10\.00 Hz/.test(m0) && /Mean frequency: 405\.00 Hz/.test(m0), m0);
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
  rec('E.02', 'preset Match frequencies → beat 0', /beat frequency: 0\.00 Hz/.test(await p5.textContent('#metrics')) && await p5.inputValue('#fb') === await p5.inputValue('#fa'));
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
      const info = await hp.evaluate(() => { const cards = [...document.querySelectorAll('.lab-card')]; return { cards: cards.map(c => ({ t: c.querySelector('h3').textContent, href: c.querySelector('h3 a').href, img: c.querySelector('img').currentSrc.split('/').pop(), nw: c.querySelector('img').naturalWidth, nh: c.querySelector('img').naturalHeight })), diabetes: !!document.querySelector('a[href="diabetes-across-the-world/"]') && /Diabetes Across the World/.test(document.body.innerText), toc: [...document.querySelectorAll('.toc a')].map(a => a.textContent), over: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
      const ok = r.status() === 200 && info.cards.length === 2 && info.cards[0].href === 'https://jalam1001.github.io/virtual-light-panel/' && info.cards[1].href === 'https://jalam1001.github.io/virtual-sound-lab/' && info.cards.every(c => c.nw > 0) && info.diabetes && info.over <= 0;
      rec('HVH', 'Research page ' + vp.width + 'px: HTTP ' + r.status() + ', 2 lab cards with loaded images, Diabetes entry intact, no overflow', ok, JSON.stringify(info));
      if (vp.width === 1280) { await hp.locator('#laboratories').scrollIntoViewIfNeeded(); await hp.screenshot({ path: '/workspace/vsl-tests/hvh-research.png' }); }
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

  for (const [k, v] of Object.entries(errs)) rec('Errors', k + ': zero console errors / page errors', v.length === 0, v.join(' | ') || 'none');
  await browser.close();
  const fails = results.filter(r => !r.pass);
  for (const r of results) console.log((r.pass ? 'PASS' : 'FAIL') + ' [' + r.group + '] ' + r.name + (r.detail ? ' — ' + r.detail : ''));
  console.log('TOTAL ' + results.length + ' · PASS ' + (results.length - fails.length) + ' · FAIL ' + fails.length);
  require('fs').writeFileSync(process.env.OUT || '/workspace/vsl-tests/results.json', JSON.stringify(results, null, 1));
})().catch(e => { console.error('FATAL', e); process.exit(2); });
