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
  const REDUZ = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.body.insertAdjacentHTML('beforeend', `
<dialog class="vr" id="vrPromo" aria-labelledby="vrT">
  <div class="vr__card">
    <button type="button" class="vr__x" aria-label="Fechar promoção"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <div class="vr__ceu">
      <video muted loop playsinline preload="none" poster="assets/img/verao/mar.jpg" aria-hidden="true"></video>
      <p class="vr__script" aria-hidden="true">é verão</p>
      <figure class="vr__pol vr__pol--a"><img src="assets/img/verao/brow-lamination.webp" width="600" height="312" alt="Sobrancelhas depois do brow lamination"><figcaption>brow lamination</figcaption></figure>
      <figure class="vr__pol vr__pol--b"><img src="assets/img/verao/lash-lifting.webp" width="341" height="340" alt="Cílios antes e depois do lash lifting"><figcaption>lash lifting</figcaption></figure>
    </div>
    <div class="vr__txt">
      <p class="vr__quando">Só em janeiro</p>
      <h2 id="vrT">Agendou brow ou lash? O presente é seu.</h2>
      <div class="vr__gift">
        <span class="vr__gfoto"><img src="assets/img/verao/spa-labial.webp" width="870" height="580" alt="Lábios depois do spa labial">
          <svg class="vr__caixa" viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="26" width="48" height="32" rx="4" fill="#B4565C"/><rect x="5" y="18" width="54" height="12" rx="4" fill="#C96B70"/><rect x="28" y="18" width="8" height="40" fill="#FFE9A8"/><path d="M32 18C24 2 8 8 18 18zM32 18C40 2 56 8 46 18z" fill="#FFE9A8"/></svg></span>
        <p><strong>você ganhou</strong><span>um spa labial (R$ 20)</span></p>
      </div>
      <p>Pra aproveitar o calor, a praia e o mar sem preocupação.</p>
      <div class="vr__btns">
        <a class="vr__btn" data-s="brow" href="${zap('brow lamination')}" target="_blank" rel="noopener"><b>Quero brow lamination</b><span>R$ 145</span></a>
        <a class="vr__btn" data-s="lash" href="${zap('lash lifting')}" target="_blank" rel="noopener"><b>Quero lash lifting</b><span>R$ 160</span></a>
      </div>
      <small>Presente válido para agendamentos feitos em janeiro.</small>
    </div>
  </div>
</dialog>
<button type="button" class="vr__chip" id="vrChip">presente de verão</button>`);

  const d = document.getElementById('vrPromo'), chip = document.getElementById('vrChip'), v = d.querySelector('video');
  const VISTO = 'vrVisto';
  const lido = () => { try { return sessionStorage.getItem(VISTO); } catch (e) { return null; } };
  const marcar = () => { try { sessionStorage.setItem(VISTO, '1'); } catch (e) {} };
  const passou = () => hero.getBoundingClientRect().bottom < innerHeight * .15;
  const abrir = () => {
    if (d.open) return;
    if (!v.src) v.src = 'assets/video/verao-mar.mp4';
    d.showModal(); chip.classList.remove('is-on'); marcar();
    if (!REDUZ) v.play().catch(() => {});
    window.studioTrack && window.studioTrack('promo-verao', 'abrir');
  };
  d.addEventListener('close', () => { v.pause(); chip.classList.toggle('is-on', passou()); });
  d.querySelector('.vr__x').addEventListener('click', () => d.close());
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  d.querySelectorAll('.vr__btn').forEach(a => a.addEventListener('click', () => {
    window.studioTrack && window.studioTrack('promo-verao', a.dataset.s);
    d.close();
  }));
  chip.addEventListener('click', abrir);
  const ver = () => {
    if (!passou()) { chip.classList.remove('is-on'); return; }
    if (!lido()) abrir(); else if (!d.open) chip.classList.add('is-on');
  };
  addEventListener('scroll', ver, { passive: true });
  ver();
})();
