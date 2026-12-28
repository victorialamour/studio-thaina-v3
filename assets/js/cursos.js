/* entrada dos cursos: a aula aparece dentro de "CURSOS" e a palavra se abre */
(function () {
  const e = document.querySelector('.cxe'); if (!e) return;
  const v = e.querySelector('video'), svg = e.querySelector('svg'), rects = svg.querySelectorAll('rect'), g = svg.querySelector('.cxe__abre'), nossos = e.querySelector('.cxe__nossos');

  // desenha a palavra no tamanho real do bloco: duas linhas no celular, uma no computador
  const desenhar = () => {
    const W = e.clientWidth, H = e.clientHeight, alto = H > W;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    rects.forEach(r => { r.setAttribute('width', W); r.setAttribute('height', H); });
    const tam = alto ? Math.min(W * .49, H * .25) : Math.min(W * .22, H * .42);
    const linhas = alto ? [['CUR', H / 2 - tam * .13], ['SOS', H / 2 + tam * .81]] : [['CURSOS', H / 2 + tam * .36]];
    g.innerHTML = linhas.map(([t, y]) => `<text x="${W / 2}" y="${y}" font-size="${tam}" textLength="${W * (alto ? .92 : .84)}" lengthAdjust="spacingAndGlyphs">${t}</text>`).join('');
    g.style.transformOrigin = `${W * .385}px ${H * .6}px`;
    nossos.style.top = Math.max(16, linhas[0][1] - tam * .78 - 72) + 'px';
  };
  desenhar(); addEventListener('resize', desenhar);
  document.fonts?.ready.then(desenhar);

  v.muted = true;
  const tocar = () => { if (!v.src) v.src = 'assets/video/curso-entrada.mp4'; v.play().catch(() => {}); };
  new IntersectionObserver(([i]) => { if (i.isIntersecting) tocar(); else v.pause(); }, { rootMargin: '300px 0px' }).observe(e);
  e.addEventListener('touchend', () => { if (v.paused) tocar(); }, { passive: true });
  new IntersectionObserver(([i], o) => { if (i.intersectionRatio >= .55) { e.classList.add('on'); o.disconnect(); } }, { threshold: .55 }).observe(e);
})();

/* a foto do gel aparece na diagonal quando chega na tela */
(function () {
  const f = document.querySelector('.cx__gel');
  if (!f || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  f.classList.add('pre');
  new IntersectionObserver(([i], o) => { if (i.isIntersecting) { f.classList.replace('pre', 'on'); o.disconnect(); } }, { threshold: .35 }).observe(f);
})();
