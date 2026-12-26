/* Promoção de verão: brow lamination ou lash lifting = spa labial de presente.
   Liga sozinha de 1 a 31 de janeiro de 2027 (horário de Pernambuco). Para ver antes: ?verao=1 */
;(function () {
  const agora = Date.now();
  const ativa = agora >= Date.parse('2027-01-01T00:00:00-03:00') && agora < Date.parse('2027-02-01T00:00:00-03:00');
  const previa = /[?&]verao=1\b/.test(location.search);
  if (!ativa && !previa) return;
  const hero = document.getElementById('inicio');
  if (!hero || typeof HTMLDialogElement !== 'function') return;
  document.documentElement.classList.add('verao');

  const zap = s => 'https://wa.me/5581992901559?text=' + encodeURIComponent('Oi Thainá, vi a promoção de verão no site e quero agendar ' + s + ' com o spa labial de presente. Está livre?');

  document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Italiana&family=Sacramento&family=Cormorant+Garamond:ital,wght@1,500&family=Jost:wght@300;400&display=swap">');
  document.body.insertAdjacentHTML('beforeend', `
<dialog class="vr" id="vrPromo" aria-labelledby="vrT">
  <div class="vr__tela" tabindex="-1" autofocus>
    <video muted loop playsinline preload="none" poster="assets/img/verao/mar.jpg" aria-hidden="true"></video>
    <button type="button" class="vr__x" aria-label="Fechar promoção"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
    <p class="vr__verao" aria-hidden="true">verão</p>
    <div class="vr__vale">
      <svg class="vr__papel" width="312" height="640" viewBox="0 0 312 640" aria-hidden="true"><mask id="vrM"><rect width="312" height="640" rx="8" fill="#fff"/><circle cx="0" cy="388" r="14" fill="#000"/><circle cx="312" cy="388" r="14" fill="#000"/><circle cx="25" cy="388" r="2.1" fill="#000"/><circle cx="35" cy="388" r="2.1" fill="#000"/><circle cx="45" cy="388" r="2.1" fill="#000"/><circle cx="55" cy="388" r="2.1" fill="#000"/><circle cx="65" cy="388" r="2.1" fill="#000"/><circle cx="75" cy="388" r="2.1" fill="#000"/><circle cx="85" cy="388" r="2.1" fill="#000"/><circle cx="95" cy="388" r="2.1" fill="#000"/><circle cx="105" cy="388" r="2.1" fill="#000"/><circle cx="115" cy="388" r="2.1" fill="#000"/><circle cx="125" cy="388" r="2.1" fill="#000"/><circle cx="135" cy="388" r="2.1" fill="#000"/><circle cx="145" cy="388" r="2.1" fill="#000"/><circle cx="155" cy="388" r="2.1" fill="#000"/><circle cx="165" cy="388" r="2.1" fill="#000"/><circle cx="175" cy="388" r="2.1" fill="#000"/><circle cx="185" cy="388" r="2.1" fill="#000"/><circle cx="195" cy="388" r="2.1" fill="#000"/><circle cx="205" cy="388" r="2.1" fill="#000"/><circle cx="215" cy="388" r="2.1" fill="#000"/><circle cx="225" cy="388" r="2.1" fill="#000"/><circle cx="235" cy="388" r="2.1" fill="#000"/><circle cx="245" cy="388" r="2.1" fill="#000"/><circle cx="255" cy="388" r="2.1" fill="#000"/><circle cx="265" cy="388" r="2.1" fill="#000"/><circle cx="275" cy="388" r="2.1" fill="#000"/><circle cx="285" cy="388" r="2.1" fill="#000"/></mask><g mask="url(#vrM)"><rect width="312" height="640" fill="#FBF7EF"/><rect x="8.5" y="8.5" width="295" height="363" fill="none" stroke="#2B2D2733"/><rect x="8.5" y="404.5" width="295" height="227" fill="none" stroke="#2B2D2733"/></g></svg>
      <img class="vr__foto" src="assets/img/verao/spa-labial.webp" width="870" height="580" alt="Lábios depois do spa labial" loading="lazy">
      <h2 id="vrT"><span class="vr__g">você ganhou</span> <span class="vr__s">um spa labial</span></h2>
      <p class="vr__c">ao agendar <b>brow lamination</b><br>ou <b>lash lifting</b></p>
      <p class="vr__f">para a boca macia depois de sol e mar</p>
      <ul class="vr__rows">
        <li><a data-s="brow" href="${zap('brow lamination')}" target="_blank" rel="noopener"><span>Brow lamination</span><span>R$ 145</span></a></li>
        <li><a data-s="lash" href="${zap('lash lifting')}" target="_blank" rel="noopener"><span>Lash lifting</span><span>R$ 160</span></a></li>
      </ul>
      <a class="vr__btn" data-s="geral" href="${zap('brow lamination ou lash lifting')}" target="_blank" rel="noopener">Resgatar pelo WhatsApp</a>
      <p class="vr__n">Válido em janeiro · com carinho, Thainá</p>
    </div>
    <img class="vr__fig vr__fig--b" src="assets/img/verao/estrela.webp" alt="" loading="lazy">
  </div>
</dialog>
<button type="button" class="vr__chip" id="vrChip">presente de verão</button>`);

  const d = document.getElementById('vrPromo'), chip = document.getElementById('vrChip'), v = d.querySelector('video');
  // iOS: muted tem de ser propriedade; em modo de pouca energia o play só passa depois de um toque
  v.muted = true;
  const tocar = () => v.play().catch(() => {});
  ['touchend', 'click'].forEach(e => d.addEventListener(e, () => { if (d.open && v.paused) tocar(); }));
  const VISTO = 'vrVisto';
  const lido = () => { try { return sessionStorage.getItem(VISTO); } catch (e) { return null; } };
  const marcar = () => { try { sessionStorage.setItem(VISTO, '1'); } catch (e) {} };
  const passou = () => hero.getBoundingClientRect().bottom < innerHeight * .15;
  const abrir = () => {
    if (d.open) return;
    if (!v.src) v.src = 'assets/video/verao-mar.mp4';
    ajustar(); d.showModal(); chip.classList.remove('is-on'); marcar();
    tocar();
    window.studioTrack && window.studioTrack('promo-verao', 'abrir');
  };
  const ajustar = () => d.style.setProperty('--z', Math.min(1, (innerWidth - 24) / 390, (innerHeight - 24) / 780));
  addEventListener('resize', ajustar);
  d.addEventListener('close', () => { v.pause(); chip.classList.toggle('is-on', passou()); });
  d.querySelector('.vr__x').addEventListener('click', () => d.close());
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  d.querySelectorAll('[data-s]').forEach(a => a.addEventListener('click', () => {
    window.studioTrack && window.studioTrack('promo-verao', a.dataset.s);
    d.close();
  }));
  chip.addEventListener('click', abrir);
  const ver = () => {
    if (!passou()) { chip.classList.remove('is-on'); return; }
    if (!lido()) abrir(); else if (!d.open) chip.classList.add('is-on');
  };
  addEventListener('scroll', ver, { passive: true });
  if (previa) abrir(); else ver();
})();
