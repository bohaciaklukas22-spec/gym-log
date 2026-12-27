/* The last screen is shown right away, before the saved data is read. app.js replaces it with the live one. */
(() => {
  try {
    const s = JSON.parse(localStorage.getItem('gym.snap') || 'null'), age = s && Date.now() - s.at; if (!s || age < 0) return;
    if (s.v === 'log' ? age > 17e5 : new Date(s.at).toDateString() !== new Date().toDateString()) return;
    const e = document.documentElement, $ = i => document.getElementById(i); e.className = s.c; e.setAttribute('style', s.s); document.body.className = s.b;
    $('app').innerHTML = s.app; $('foot').innerHTML = s.foot; $('top').innerHTML = s.top; $('top').hidden = s.v === 'log'; scrollTo(0, s.y); window.SNAP = s;
  } catch { /* the normal start */ }
})();
