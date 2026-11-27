// Relógio virtual para gravar o jogo quadro a quadro (injetado antes do jogo carregar).
// Tudo que mede tempo no JS (rAF, setTimeout, performance.now, Date.now) e o áudio passam a andar
// só quando o gravador manda (__vt.tick). O áudio é um OfflineAudioContext que renderiza em passo
// com o vídeo: no fim sai um WAV perfeitamente sincronizado com os quadros.
(() => {
  let now = 0, tid = 1, raf = [];
  const timers = new Map();
  const T0 = 1764000000000;
  performance.now = () => now;
  const RD = Date;
  Date.now = () => T0 + now;
  window.setTimeout = (fn, ms = 0, ...a) => { const id = tid++; timers.set(id, { t: now + Math.max(0, +ms || 0), fn, a }); return id; };
  window.clearTimeout = id => { timers.delete(id); };
  window.setInterval = (fn, ms = 0, ...a) => { const id = tid++; timers.set(id, { t: now + Math.max(1, +ms || 0), fn, a, every: Math.max(1, +ms || 0) }); return id; };
  window.clearInterval = id => { timers.delete(id); };
  window.requestAnimationFrame = cb => { const id = tid++; raf.push({ id, cb }); return id; };
  window.cancelAnimationFrame = id => { raf = raf.filter(r => r.id !== id); };

  // áudio: um contexto offline longo (o gravador define a duração antes de carregar)
  const SR = 48000, SECS = window.__AUDIO_SECONDS || 90;
  let actx = null, audioT = 0, ideal = 0, rendering = null;
  function makeCtx() {
    if (actx) return actx;
    actx = new OfflineAudioContext(2, Math.ceil(SR * SECS), SR);
    actx.resume = function () { return Promise.resolve(); };   // o jogo chama resume() ao tocar; quem manda é o relógio
    Object.defineProperty(actx, 'state', { get: () => 'running' });   // para o jogo, o áudio está sempre tocando (a música só agenda assim)
    return actx;
  }
  function FakeAC() { return makeCtx(); }
  window.AudioContext = FakeAC; window.webkitAudioContext = FakeAC;
  const realResume = OfflineAudioContext.prototype.resume;

  // animações CSS (painel, HUD) também no relógio virtual
  const anims = new WeakMap();
  function cssAnims() {
    let list = [];
    try { list = document.getAnimations(); } catch (e) { return; }
    for (const an of list) {
      let st = anims.get(an);
      if (st == null) { st = now; anims.set(an, st); }
      try { if (an.playState !== 'paused') an.pause(); an.currentTime = now - st; } catch (e) { /* ignora */ }
    }
  }

  // o áudio anda junto com o relógio, a partir do momento em que o jogo cria o contexto
  const Q = 128 / SR, qz = t => Math.ceil(t / Q - 1e-9) * Q;
  async function audioStep(sec) {
    if (!actx) return;
    ideal += sec; const t = qz(ideal);
    if (!rendering) {
      const p = actx.suspend(Math.max(t, Q));
      rendering = actx.startRendering();
      rendering.then(b => { window.__vt.buffer = b; });
      await p.catch(() => {}); audioT = Math.max(t, Q); return;
    }
    if (t <= audioT + 1e-9) return;
    const p = actx.suspend(t);
    realResume.call(actx);
    await p.catch(() => {});
    audioT = t;
  }

  window.__vt = {
    get now() { return now; },
    get audioT() { return audioT; },
    buffer: null,
    ctx: () => actx,
    // avança ms (o laço do jogo roda a cada passo de 1/60 s)
    async tick(ms = 1000 / 60, draw = true) {
      const target = now + ms;
      for (;;) {
        let next = null;
        for (const [id, x] of timers) if (x.t <= target && (!next || x.t < next[1].t)) next = [id, x];
        if (!next) break;
        const [id, x] = next;
        now = Math.max(now, x.t);
        if (x.every) x.t += x.every; else timers.delete(id);
        try { x.fn(...x.a); } catch (e) { console.error(e); }
      }
      now = target;
      const q = raf; raf = [];
      const GG = typeof Game !== 'undefined' ? Game : null; if (GG && GG.acc != null) GG.acc += 1e-7;   // sem tremer entre 0 e 2 passos por quadro
      const G = GG, rd = G && G.render;
      if (!draw && rd) G.render = function () {};   // quadro intermediário: a simulação anda, o desenho espera
      for (const r of q) { try { r.cb(now); } catch (e) { console.error(e); } }
      if (!draw && rd) G.render = rd;
      cssAnims();
      await audioStep(ms / 1000);
    },
    // termina o áudio e devolve o WAV (base64) do trecho [a, b] em segundos
    async finish(a, b) {
      if (!actx) return null;
      if (!rendering) return null;
      realResume.call(actx);
      const buf = await rendering;
      const s0 = Math.max(0, Math.floor(a * SR)), s1 = Math.min(buf.length, Math.ceil(b * SR)), n = s1 - s0;
      const L = buf.getChannelData(0), R = buf.getChannelData(1);
      const out = new DataView(new ArrayBuffer(44 + n * 4));
      const w = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
      w(0, 'RIFF'); out.setUint32(4, 36 + n * 4, true); w(8, 'WAVE'); w(12, 'fmt '); out.setUint32(16, 16, true);
      out.setUint16(20, 1, true); out.setUint16(22, 2, true); out.setUint32(24, SR, true); out.setUint32(28, SR * 4, true);
      out.setUint16(32, 4, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, n * 4, true);
      for (let i = 0; i < n; i++) {
        const l = Math.max(-1, Math.min(1, L[s0 + i])), r = Math.max(-1, Math.min(1, R[s0 + i]));
        out.setInt16(44 + i * 4, l * 32767, true); out.setInt16(46 + i * 4, r * 32767, true);
      }
      const u8 = new Uint8Array(out.buffer); let s = '';
      for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
      return btoa(s);
    },
  };
})();
