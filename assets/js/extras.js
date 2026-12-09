/* Extras: vídeo do topo adiado + medição de cliques (sem cookies, sem dados pessoais) */
(function () {
  'use strict';

  /* ---- Vídeo do topo: carrega depois da página e não em conexão fraca / modo economia ---- */
  function initHeroVideo () {
    const v = document.querySelector('.hero__video'); if (!v) return;
    const src = v.querySelector('source[data-src]'); if (!src) return;
    const c = navigator.connection || {};
    const slow = c.saveData || /(^|-)2g$/.test(c.effectiveType || '');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (slow || reduce) return; // fica só o pôster
    const go = () => { src.src = src.dataset.src; v.load(); const p = v.play(); if (p && p.catch) p.catch(() => {}); };
    setTimeout(go, 400);
  }
  if (document.readyState === 'complete') initHeroVideo(); else addEventListener('load', initHeroVideo);

  /* ---- Medição: manda para o GoatCounter quando houver código. Sem código, não envia nada. ---- */
  // Configure em index.html:  <meta name="analytics-goatcounter" content="SEU-CODIGO">
  const code = (document.querySelector('meta[name="analytics-goatcounter"]') || {}).content;
  if (code) {
    const s = document.createElement('script');
    s.async = true; s.dataset.goatcounter = 'https://' + code + '.goatcounter.com/count';
    s.src = 'https://gc.zgo.at/count.js'; document.head.appendChild(s);
  }
  function track (name, extra) {
    const label = 'evento/' + name + (extra ? '/' + extra : '');
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: label, title: label, event: true }); } catch (e) {}
    if (window.__trackLog) window.__trackLog.push(label);
  }
  window.studioTrack = track;

  const where = el => { const s = el.closest('section,header,footer,aside,[id]'); return (s && (s.id || s.className.split(' ')[0])) || 'pagina'; };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="wa.me"]'); if (a) track('whatsapp', where(a));
    const t = e.target.closest('.cx__tabs [data-course],.price__tabs [data-plan]'); if (t) track('curso', t.textContent.trim().toLowerCase().replace(/\s+/g, '-'));
  }, true);
  document.addEventListener('submit', e => { if (e.target.id === 'book') track('agenda-enviada'); }, true);

  // profundidade de rolagem
  const marks = [25, 50, 75, 100], seen = {};
  addEventListener('scroll', () => {
    const p = (scrollY + innerHeight) / document.documentElement.scrollHeight * 100;
    marks.forEach(m => { if (p >= m - 1 && !seen[m]) { seen[m] = 1; track('rolagem', m + '%'); } });
  }, { passive: true });
})();
