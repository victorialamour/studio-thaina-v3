/* Simulador do mapa do rosto. Roda inteiro no aparelho: a foto não é enviada nem guardada. */
(function () {
  'use strict';
  const root = document.getElementById('simulador'); if (!root) return;
  const $ = s => root.querySelector(s);
  const file = $('#simFile'), sample = $('#simSample'), canvas = $('#simCanvas'), status = $('#simStatus'),
        result = $('#simResult'), save = $('#simSave'), cta = $('#simCta'), reads = $('#simReads'), stage = $('#simStage');
  const track = (n, x) => window.studioTrack && window.studioTrack(n, x);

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

  async function toBitmap (src) {
    if (src instanceof Blob) return createImageBitmap(src, { imageOrientation: 'from-image' });
    const r = await fetch(src); return createImageBitmap(await r.blob());
  }

  async function run (src, kind) {
    stage.hidden = false; result.hidden = true; save.hidden = true;
    say('Lendo o seu rosto… na primeira vez demora alguns segundos.');
    try {
      const bmp = await toBitmap(src);
      const k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
      const W = Math.round(bmp.width * k), H = Math.round(bmp.height * k);
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext('2d'); ctx.drawImage(bmp, 0, 0, W, H);
      const det = (await load()).detect(canvas);
      if (!det.faceLandmarks.length) { say('Não encontrei um rosto. Tente uma selfie de frente, com boa luz e o cabelo fora do rosto.', true); return; }
      if (det.faceLandmarks.length > 1) { say('Apareceu mais de um rosto na foto. Envie uma foto só sua.', true); return; }
      const out = analyze(det.faceLandmarks[0], W, H);
      const fw = out.xR - out.xL, fh = out.chin - out.top, cx = (out.xL + out.xR) / 2, cy = (out.top + out.chin) / 2;
      let rw = Math.min(W, fw * 2.6), rh = Math.min(H, rw * 1.25); rw = Math.min(rw, rh / 1.25);
      const x0 = Math.max(0, Math.min(W - rw, cx - rw / 2)), y0 = Math.max(0, Math.min(H - rh, cy - rh * 0.5));
      const sc = Math.min(1.6, 900 / rw), cw = Math.round(rw * sc), ch = Math.round(rh * sc);
      const crop = document.createElement("canvas"); crop.width = W; crop.height = H; crop.getContext("2d").drawImage(canvas, 0, 0);
      canvas.width = cw; canvas.height = ch;
      const c2 = canvas.getContext("2d"); c2.drawImage(crop, x0, y0, rw, rh, 0, 0, cw, ch);
      c2.setTransform(sc, 0, 0, sc, -x0 * sc, -y0 * sc);
      draw(c2, out, fw * sc / 230 / sc);
      show(out);
      say('');
      track('simulador', kind);
    } catch (e) {
      console.error(e);
      say('Não consegui abrir o simulador agora (precisa de internet). Você pode agendar a avaliação pelo WhatsApp.', true);
    }
  }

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
      sides, top: top.y, glab: glab.y, base: base.y, chin: chin.y, xL: cheekL.x, xR: cheekR.x,
      thirds: [t1 / tt * 100, t2 / tt * 100, t3 / tt * 100],
      eyes: between / eyeW, shape: dist(cheekL, cheekR) / dist(top, chin),
    };
  }

  function halo (ctx, w, draw) { ctx.lineWidth = w + 3; ctx.strokeStyle = 'rgba(35,39,31,.55)'; draw(); ctx.lineWidth = w; ctx.strokeStyle = 'rgba(255,250,244,.95)'; draw(); }

  function draw (ctx, o, W) {
    const u = Math.max(.6, W);
    ctx.lineCap = 'round'; ctx.font = '600 ' + 13 * u + 'px "Plus Jakarta Sans",system-ui,sans-serif';
    // terços
    const pad = (o.xR - o.xL) * .12;
    [o.top, o.glab, o.base, o.chin].forEach((y, i) => {
      ctx.setLineDash([6 * u, 6 * u]);
      halo(ctx, 1.4 * u, () => { ctx.beginPath(); ctx.moveTo(o.xL - pad, y); ctx.lineTo(o.xR + pad, y); ctx.stroke(); });
    });
    ctx.setLineDash([]);
    // guias da sobrancelha
    o.sides.forEach((s, i) => {
      [s.start, s.arch, s.end].forEach(p => {
        const ex = { x: p.x + (p.x - s.A.x) * .12, y: p.y + (p.y - s.A.y) * .12 };
        halo(ctx, 1.4 * u, () => { ctx.beginPath(); ctx.moveTo(s.A.x, s.A.y); ctx.lineTo(ex.x, ex.y); ctx.stroke(); });
      });
      ctx.fillStyle = '#FFFAF4'; ctx.beginPath(); ctx.arc(s.A.x, s.A.y, 3.2 * u, 0, 7); ctx.fill();
      [["início", s.start, 9, 18, "left"], ["arco", s.arch, -4, -12, "right"], ["fim", s.end, -10, 5, "right"]].forEach(([t, p, dx, dy, al]) => {
        ctx.fillStyle = "#C9696E"; ctx.strokeStyle = "#FFFAF4"; ctx.lineWidth = 2 * u;
        ctx.beginPath(); ctx.arc(p.x, p.y, 5.5 * u, 0, 7); ctx.fill(); ctx.stroke();
        if (i === 0) { ctx.textAlign = al; ctx.lineWidth = 3 * u; ctx.strokeStyle = "rgba(35,39,31,.75)"; ctx.fillStyle = "#FFFAF4"; ctx.strokeText(t, p.x + dx * u, p.y + dy * u); ctx.fillText(t, p.x + dx * u, p.y + dy * u); ctx.textAlign = "left"; }
      });
    });
  }

  const f = n => Math.round(n);
  function show (o) {
    const [a, b, c] = o.thirds, mx = Math.max(a, b, c), mn = Math.min(a, b, c);
    const names = ['superior', 'médio', 'inferior'];
    const big = names[o.thirds.indexOf(mx)];
    const th = mx - mn <= 6 ? 'Os três terços estão equilibrados.' : 'O terço ' + big + ' é o mais longo. O desenho pode ajudar a equilibrar essa proporção.';
    const ey = o.eyes < .95 ? 'olhos mais próximos: começar a sobrancelha um pouco mais afastada do nariz abre o olhar.' : o.eyes > 1.15 ? 'olhos mais afastados: começar a sobrancelha um pouco mais perto do nariz aproxima o olhar.' : 'olhos em distância equilibrada.';
    const sh = o.shape < .74 ? 'um rosto mais alongado' : o.shape > .86 ? 'um rosto mais arredondado' : 'proporção de largura e altura equilibrada';
    reads.innerHTML =
      '<li><b>Terços do rosto</b><span>' + f(a) + '% · ' + f(b) + '% · ' + f(c) + '%. ' + th + '</span></li>' +
      '<li><b>Distância entre os olhos</b><span>' + o.eyes.toFixed(2).replace('.', ',') + ' vez(es) a largura de um olho: ' + ey + '</span></li>' +
      '<li><b>Proporção do rosto</b><span>Largura sobre altura em ' + o.shape.toFixed(2).replace('.', ',') + ': ' + sh + '.</span></li>';
    cta.href = 'https://wa.me/5581992901559?text=' + encodeURIComponent('Oi Thainá, fiz a simulação do mapa no site (terços ' + f(a) + '/' + f(b) + '/' + f(c) + ') e quero agendar uma avaliação de verdade.');
    result.hidden = false; save.hidden = false;
  }

  file.addEventListener('change', () => { const f0 = file.files && file.files[0]; if (f0) run(f0, 'selfie'); file.value = ''; });
  sample.addEventListener('click', () => run('assets/img/curso-aperfeicoamento.webp', 'exemplo'));
  save.addEventListener('click', () => {
    canvas.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'meu-mapa-studio-thaina.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); track('simulador', 'salvar'); }, 'image/png');
  });
  cta.addEventListener('click', () => track('simulador', 'agendar'));
})();
