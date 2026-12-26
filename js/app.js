(function () {
  'use strict';
  var TABS = ['diagnostics', 'entrainment', 'musical-affinity', 'therapeutics'];
  function show(id, focus) {
    if (TABS.indexOf(id) < 0) id = TABS[0];
    TABS.forEach(function (t) {
      var panel = document.getElementById(t), tab = document.getElementById('tab-' + t), on = t === id;
      panel.hidden = !on;
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.tabIndex = on ? 0 : -1;
    });
    document.title = document.getElementById('tab-' + id).textContent + ' · Virtual Sound Laboratory';
    if (focus) document.getElementById('tab-' + id).focus();
  }
  function fromHash() { show(decodeURIComponent(location.hash.replace(/^#/, ''))); window.scrollTo(0, 0); }
  window.addEventListener('hashchange', fromHash);
  document.querySelector('.tabs').addEventListener('keydown', function (e) {
    var cur = TABS.indexOf((location.hash || '#diagnostics').slice(1)), n;
    if (cur < 0) cur = 0;
    if (e.key === 'ArrowRight') n = (cur + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') n = (cur + TABS.length - 1) % TABS.length;
    else return;
    e.preventDefault();
    location.hash = TABS[n];
    show(TABS[n], true);
  });
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  show(decodeURIComponent(location.hash.replace(/^#/, '')));
  if (location.hash) window.addEventListener('load', function () { window.scrollTo(0, 0); });

  // Beat-frequency visualizer (illustrative; no audio)
  var a = document.getElementById('bf1'), b = document.getElementById('bf2');
  function draw() {
    var f = +a.value, g = +b.value, w = '', e = '', l = '';
    document.getElementById('bf1v').value = f + ' Hz';
    document.getElementById('bf2v').value = g + ' Hz';
    document.getElementById('beatv').value = Math.abs(f - g);
    document.getElementById('meanv').value = (f + g) / 2;
    for (var i = 0; i <= 1800; i++) {
      var t = i / 1800 * 0.3, x = (i / 3).toFixed(2), v = 50 * Math.abs(Math.cos(Math.PI * (g - f) * t));
      w += (i ? 'L' : 'M') + x + ',' + (70 - 25 * (Math.sin(2 * Math.PI * f * t) + Math.sin(2 * Math.PI * g * t))).toFixed(2);
      e += (i ? 'L' : 'M') + x + ',' + (70 - v).toFixed(2);
      l += (i ? 'L' : 'M') + x + ',' + (70 + v).toFixed(2);
    }
    document.getElementById('bwave').setAttribute('d', w);
    document.getElementById('benv').setAttribute('d', e + l);
  }
  a.addEventListener('input', draw);
  b.addEventListener('input', draw);
  draw();
})();
