/* Mapa do rosto: roda inteiro no aparelho; a foto não é enviada nem guardada. */
(function () {
  'use strict';
  const root = document.getElementById('simulador'); if (!root) return;
  const $ = s => root.querySelector(s);
  const file = $('#simFile'), canvas = $('#simCanvas'), status = $('#simStatus'), stage = $('#simStage'),
        result = $('#simResult'), save = $('#simSave'), cta = $('#simCta'), reads = $('#simReads'), steps = [...root.querySelectorAll('#simSteps li')];
  const track = (n, x) => window.studioTrack && window.studioTrack(n, x);
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  const BUNDLE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
  let lm = null, loading = null;

  function load () {
    if (lm) return Promise.resolve(lm);
    if (!loading) loading = (async () => {
      const m = await import(BUNDLE + '/vision_bundle.mjs');
      const fs = await m.FilesetResolver.forVisionTasks(BUNDLE + '/wasm');
      lm = await m.FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: MODEL, delegate: 'CPU' }, runningMode: 'IMAGE', numFaces: 2 });
      return lm;
    })().catch(err => { loading = null; throw err; });
    return loading;
  }

  const say = (t, err) => { status.textContent = t; status.dataset.err = err ? '1' : ''; };
  const mark = (n, st) => steps.forEach((li, i) => { if (i + 1 === n) li.dataset.s = st; });
  const resetSteps = () => steps.forEach(li => { li.dataset.s = ''; });

  async function run (blob) {
    stage.classList.remove('is-done'); stage.classList.add('is-run'); stage.dataset.has = '1';
    result.hidden = true; save.hidden = true; resetSteps(); { const o = $('#simOk'), b = $('#simSend'); if (o) o.checked = false; if (b) b.disabled = true; } mark(1, 'run');
    say('Lendo o seu rosto… na primeira vez demora alguns segundos.');
    try {
      const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
      const k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
      const W = Math.round(bmp.width * k), H = Math.round(bmp.height * k);
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext('2d'); ctx.drawImage(bmp, 0, 0, W, H);
      const det = (await load()).detect(canvas);
      if (!det.faceLandmarks.length) { fail('Não encontrei um rosto. Tente uma selfie de frente, com boa luz e o cabelo fora do rosto.'); return; }
      if (det.faceLandmarks.length > 1) { fail('Apareceu mais de um rosto na foto. Envie uma foto só sua.'); return; }
      const o = analyze(det.faceLandmarks[0], W, H);
      mark(1, 'ok');
      // recorte no rosto
      const fw = o.xR - o.xL, cx = (o.xL + o.xR) / 2, cy = (o.top + o.chin) / 2;
      let rw = Math.min(W, fw * 2.6), rh = Math.min(H, rw * 1.25); rw = Math.min(rw, rh / 1.25);
      const x0 = Math.max(0, Math.min(W - rw, cx - rw / 2)), y0 = Math.max(0, Math.min(H - rh, cy - rh * 0.5));
      const sc = Math.min(1.6, 900 / rw), cw = Math.round(rw * sc), ch = Math.round(rh * sc);
      const src = document.createElement('canvas'); src.width = W; src.height = H; src.getContext('2d').drawImage(canvas, 0, 0);
      canvas.width = cw; canvas.height = ch;
      const c2 = canvas.getContext('2d'); c2.drawImage(src, x0, y0, rw, rh, 0, 0, cw, ch);
      c2.setTransform(sc, 0, 0, sc, -x0 * sc, -y0 * sc);
      const u = Math.max(.6, fw / 230);
      stage.classList.remove('is-run');
      drawDots(c2, o, u);
      await sleep(260); mark(2, 'run'); drawThirds(c2, o, u); mark(2, 'ok');
      await sleep(260); mark(3, 'run'); show(o); mark(3, 'ok');
      await sleep(260); mark(4, 'run'); drawBrows(c2, o, u); mark(4, 'ok');
      stage.classList.add('is-done'); say('');
      track('simulador', 'selfie');
    } catch (e) {
      console.error(e);
      fail('Não consegui abrir o mapa agora (precisa de internet). Você pode agendar a avaliação pelo WhatsApp.');
    }
  }
  function fail (t) { stage.classList.remove('is-run'); resetSteps(); say(t, true); }

  function analyze (L, W, H) {
    const P = i => ({ x: L[i].x * W, y: L[i].y * H });
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const sides = [
      { alar: 129, pupil: 468, iris: [469, 470, 471, 472], corner: 33, brow: [70, 63, 105, 66, 107], browIn: 107, browOut: 70, dir: -1 },
      { alar: 358, pupil: 473, iris: [474, 475, 476, 477], corner: 263, brow: [336, 296, 334, 293, 300], browIn: 336, browOut: 300, dir: 1 },
    ].map(s => {
      const A = P(s.alar), pu = P(s.pupil), C = P(s.corner);
      const r = s.iris.reduce((t, i) => t + dist(pu, P(i)), 0) / s.iris.length;
      const E = { x: pu.x + s.dir * r, y: pu.y };
      const peakY = Math.min(...s.brow.map(i => P(i).y));
      const inY = P(s.browIn).y, outY = P(s.browOut).y;
      const at = (T, y) => ({ x: A.x + (T.x - A.x) * (A.y - y) / (A.y - T.y), y });
      return { A, start: { x: A.x, y: inY }, arch: at(E, peakY), end: at(C, outY) };
    });
    const top = P(10), glab = { y: (P(107).y + P(336).y) / 2 }, base = P(2), chin = P(152);
    const cheekL = P(234), cheekR = P(454);
    const t1 = glab.y - top.y, t2 = base.y - glab.y, t3 = chin.y - base.y, tt = t1 + t2 + t3;
    const eyeW = (dist(P(33), P(133)) + dist(P(263), P(362))) / 2, between = dist(P(133), P(362));
    return {
      pts: L.map(p => ({ x: p.x * W, y: p.y * H })), sides, top: top.y, glab: glab.y, base: base.y, chin: chin.y, xL: cheekL.x, xR: cheekR.x,
      thirds: [t1 / tt * 100, t2 / tt * 100, t3 / tt * 100],
      eyes: between / eyeW, shape: dist(cheekL, cheekR) / dist(top, chin),
    };
  }

  function halo (ctx, w, fn) { ctx.lineWidth = w + 3; ctx.strokeStyle = 'rgba(35,39,31,.55)'; fn(); ctx.lineWidth = w; ctx.strokeStyle = 'rgba(255,250,244,.95)'; fn(); }
  function drawDots (ctx, o, u) {
    ctx.fillStyle = 'rgba(255,250,244,.55)';
    o.pts.forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, 1.1 * u, 0, 7); ctx.fill(); });
  }
  function drawThirds (ctx, o, u) {
    const pad = (o.xR - o.xL) * .12;
    ctx.setLineDash([6 * u, 6 * u]);
    [o.top, o.glab, o.base, o.chin].forEach(y => halo(ctx, 1.4 * u, () => { ctx.beginPath(); ctx.moveTo(o.xL - pad, y); ctx.lineTo(o.xR + pad, y); ctx.stroke(); }));
    ctx.setLineDash([]);
  }
  function drawBrows (ctx, o, u) {
    ctx.lineCap = 'round'; ctx.font = '600 ' + 13 * u + 'px "Plus Jakarta Sans",system-ui,sans-serif';
    o.sides.forEach((s, i) => {
      [s.start, s.arch, s.end].forEach(p => {
        const ex = { x: p.x + (p.x - s.A.x) * .12, y: p.y + (p.y - s.A.y) * .12 };
        halo(ctx, 1.4 * u, () => { ctx.beginPath(); ctx.moveTo(s.A.x, s.A.y); ctx.lineTo(ex.x, ex.y); ctx.stroke(); });
      });
      ctx.fillStyle = '#FFFAF4'; ctx.beginPath(); ctx.arc(s.A.x, s.A.y, 3.2 * u, 0, 7); ctx.fill();
      [['início', s.start, 9, 18, 'left'], ['arco', s.arch, -4, -12, 'right'], ['fim', s.end, -10, 5, 'right']].forEach(([t, p, dx, dy, al]) => {
        ctx.fillStyle = '#C9696E'; ctx.strokeStyle = '#FFFAF4'; ctx.lineWidth = 2 * u;
        ctx.beginPath(); ctx.arc(p.x, p.y, 5.5 * u, 0, 7); ctx.fill(); ctx.stroke();
        if (i === 0) { ctx.textAlign = al; ctx.lineWidth = 3 * u; ctx.strokeStyle = 'rgba(35,39,31,.75)'; ctx.fillStyle = '#FFFAF4'; ctx.strokeText(t, p.x + dx * u, p.y + dy * u); ctx.fillText(t, p.x + dx * u, p.y + dy * u); ctx.textAlign = 'left'; }
      });
    });
  }

  const f = n => Math.round(n), c1 = n => n.toFixed(2).replace('.', ',');
  const pos = (v, a, b) => Math.max(2, Math.min(98, (v - a) / (b - a) * 100));
  function show (o) {
    const [a, b, c] = o.thirds;
    reads.innerHTML =
      '<li><b>Terços do rosto</b><div class="bar3" role="img" aria-label="Superior ' + f(a) + '%, médio ' + f(b) + '%, inferior ' + f(c) + '%"><i style="flex:' + a + '"><em>' + f(a) + '%</em></i><i style="flex:' + b + '"><em>' + f(b) + '%</em></i><i style="flex:' + c + '"><em>' + f(c) + '%</em></i></div><span>Superior, médio e inferior, medidos nesta foto.</span><span class="sim__fact">Na teoria clássica de proporção os três terços seriam iguais. Quase ninguém é assim, e isso faz parte do que torna cada rosto único.</span></li>' +
      '<li><b>Distância entre os olhos</b><div class="scale"><i style="left:' + pos(o.eyes, .6, 1.6) + '%"></i></div><span>' + c1(o.eyes) + ' vez a largura de um olho.</span><span class="sim__fact">Uma referência muito citada é que entre os olhos caiba cerca de um olho. Variar disso é comum e normal.</span></li>' +
      '<li><b>Proporção do rosto</b><div class="scale"><i style="left:' + pos(o.shape, .6, 1) + '%"></i></div><span>Largura sobre altura: ' + c1(o.shape) + '.</span><span class="sim__fact">É só uma medida de proporção. Ela não define um "tipo" de rosto.</span></li>' +
      '<li><b>Início, arco e fim</b><span>Os três pontos de referência que aparecem em cada sobrancelha na imagem.</span><span class="sim__fact">Esses pontos são usados como ponto de partida em qualquer rosto. Onde o desenho fica de verdade depende da avaliação.</span></li>';
    cta.href = 'https://wa.me/5581992901559?text=' + encodeURIComponent('Oi Thainá, fiz o mapa do rosto no site (terços ' + f(a) + '/' + f(b) + '/' + f(c) + ') e quero agendar uma avaliação de verdade.');
    result.hidden = false; save.hidden = false;
  }

  file.addEventListener('change', () => { const f0 = file.files && file.files[0]; if (f0) run(f0); file.value = ''; });
  save.addEventListener('click', () => {
    canvas.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'meu-mapa-studio-thaina.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); track('simulador', 'salvar'); }, 'image/png');
  });
  cta.addEventListener('click', () => track('simulador', 'agendar'));
  const send = $('#simSend'), ok = $('#simOk');
  ok.addEventListener('change', () => { send.disabled = !ok.checked; });
  send.addEventListener('click', () => {
    if (!ok.checked) return;
    canvas.toBlob(async blob => {
      const msg = cta.href.split('text=')[1] ? decodeURIComponent(cta.href.split('text=')[1]) : 'Oi Thainá, fiz o mapa do rosto no site.';
      const fileObj = new File([blob], 'meu-mapa-studio-thaina.png', { type: 'image/png' });
      track('simulador', 'enviar');
      try {
        if (navigator.canShare && navigator.canShare({ files: [fileObj] })) { await navigator.share({ files: [fileObj], text: msg }); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'meu-mapa-studio-thaina.png'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      window.open(cta.href, '_blank', 'noopener');
      say('A imagem foi baixada. Anexe-a na conversa com a Thainá que acabou de abrir.');
    }, 'image/png');
  });
})();
