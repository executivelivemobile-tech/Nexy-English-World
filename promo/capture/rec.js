// Gravador: abre o jogo com o relógio virtual, anda a simulação e grava quadros + áudio sincronizado.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const GAME = 'file://' + path.join(ROOT, 'index.html');
const VT = fs.readFileSync(path.join(__dirname, 'vt.js'), 'utf8');

async function open({ level = '1-1', echo = true, audioSecs = 90, w = 3072, h = 1728, save = null, clean = true, music = false, before = null } = {}) {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(([vt, secs, save]) => {
    window.NEXY_SKIP_SPLASH = true; window.__AUDIO_SECONDS = secs;
    if (save) { try { for (const k in save) localStorage.setItem(k, save[k]); } catch (e) { /* ignora */ } }
    new Function(vt)();
  }, [VT, audioSecs, save]);
  await page.goto(GAME);
  // resolução cheia (o jogo limita a 2x; aqui desenha na escala da janela) e tela limpa para o anúncio
  await page.evaluate(([clean]) => {
    R.resize = function () {
      const vw = innerWidth, vh = innerHeight, s = Math.min(vw / CFG.VIEW_W, vh / CFG.VIEW_H), st = $('stage');
      st.style.transform = `translate(${Math.round((vw - CFG.VIEW_W * s) / 2)}px, ${Math.round((vh - CFG.VIEW_H * s) / 2)}px) scale(${s})`;
      if (Math.abs(s - this.k) > 0.01) { this.k = s; this.cv.width = Math.round(CFG.VIEW_W * s); this.cv.height = Math.round(CFG.VIEW_H * s); this.flush(); }
    };
    R.resize();
    if (clean) {
      const css = document.createElement('style');
      css.textContent = '#maphud,#hud,#wordbar,#toast,#msg,#touch,#tbopen,#testbadge{opacity:0!important;visibility:hidden!important}';
      document.head.appendChild(css);
    }
  }, [clean]);
  const R = {
    page, browser, errors,
    async tick(n = 1) { for (let i = 0; i < n; i++) await page.evaluate(() => window.__vt.tick(1000 / 60)); },
    async ticks(n) { await page.evaluate(async n => { for (let i = 0; i < n; i++) await window.__vt.tick(1000 / 60, i === n - 1); }, n); },
    eval: (fn, arg) => page.evaluate(fn, arg),
    close: () => browser.close(),
  };
  await R.ticks(30);
  await page.keyboard.press('Enter');   // a tela inicial (liga o áudio)
  await R.ticks(20);
  if (before) await page.evaluate(before);
  await page.evaluate(([level, echo, music, clean]) => {
    const G = NEXY.Game;
    if (!music && AudioSys.music) AudioSys.music.gain.value = 0;   // a trilha entra depois, contínua, na edição
    if (clean) { Echo.drawBubble = function () {}; Hints.draw = function () {}; }   // balões e placas de fora (a voz continua)
    G.noIntro = true; G.enterLevel(level);
    if (echo) { G.echoBorn = true; Echo.hidden = false; }
    window.H = {
      set(keys) { for (const k in Input.held) Input.held[k] = false; Input.touchHeld = {}; for (const k of keys) Input.held[k] = true; },
      press(k) { Input.edge(k); },
      tp(c, r, inv = 0) { const P = NEXY.P; P.dead = false; P.pitDeath = false; P.invuln = inv; NEXY.teleport(c, r); },
      noEnemies() { NEXY.Ents.list = NEXY.Ents.list.filter(e => !e.enemy || e.persist); NEXY.World.spawns.forEach(s => { s.state = 'consumed'; }); },
      give(...w) { NEXY.give(...w); },
      // onde a Nexy está na tela (px da janela), para o recorte vertical seguir ela
      pilot: null,
      // piloto: anda para um lado, pula ao travar ou na beirada (como o jogador); para quando until() for verdade
      walk(dir = 1, { run = false, until = null, hold = 22, jumpAt = null } = {}) {
        let jt = 0, i = 0;
        H.pilot = () => {
          const P = NEXY.P, keys = [dir > 0 ? 'right' : 'left'].concat(run ? ['run'] : []);
          if (until && until()) { H.set([]); H.pilot = null; return; }
          const fx = dir > 0 ? P.x + P.w + 2 : P.x - 2;
          const edge = P.onGround && !NEXY.World.isFloor(Math.floor(fx / 32), Math.floor((P.y + P.h + 2) / 32));
          const forced = jumpAt && jumpAt(P);
          if (jt > 0) { keys.push('jump'); jt--; }
          else if (P.onGround && ((Math.abs(P.vx) < 5 && i > 3) || edge || forced)) { H.press('jump'); keys.push('jump'); jt = hold; }
          H.set(keys); i++;
        };
      },
      stop() { H.pilot = null; H.set([]); },
      where() { const P = NEXY.P, C = NEXY.Cam, k = innerWidth / 960; return { x: (P.x + P.w / 2 - C.x) * k, y: (P.y + P.h / 2 - C.y) * k }; },
    };
    const step0 = G.step.bind(G);
    G.step = function (dt) { if (H.pilot) { try { H.pilot(); } catch (e) { console.error(e); } } return step0(dt); };
  }, [level, echo, music, clean]);
  await R.ticks(10);
  return R;
}

// grava `frames` quadros a `fps` (60 = um quadro por passo). step(i) roda antes de cada quadro (entradas do roteiro).
async function record(R, name, { frames, fps = 60, step = null, outDir, crf = 14, meta = true, dry = false, probe = null } = {}) {
  fs.mkdirSync(outDir, { recursive: true });
  const mp4 = path.join(outDir, name + '.mp4');
  const ff = dry ? null : spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', String(crf), '-pix_fmt', 'yuv420p', mp4], { stdio: ['pipe', 'inherit', 'inherit'] });
  const per = Math.round(60 / fps), track = [];
  const a0 = await R.eval(() => window.__vt.audioT);
  for (let i = 0; i < frames; i++) {
    if (typeof step === 'function') await step(i, R);
    else if (step && step[i] != null) { const a = step[i]; const r = typeof a === 'function' ? await a(R) : await R.eval(a); if (r !== undefined && r !== null) console.log(name, i, JSON.stringify(r)); }
    await R.ticks(per);
    if (meta) track.push(await R.eval(() => H.where()));
    if (probe && i % (+process.env.PROBE_EVERY || 15) === 0) console.log(name, (i / fps).toFixed(1) + 's', JSON.stringify(await R.eval(probe)));
    if (dry) continue;
    const buf = await R.page.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  if (ff) { ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
  const a1 = await R.eval(() => window.__vt.audioT);
  if (!dry) fs.writeFileSync(path.join(outDir, name + '.json'), JSON.stringify({ fps, frames, a0, a1, track }));
  return { mp4, a0, a1 };
}

// fecha o áudio e grava o WAV do trecho [a0, a1]
async function audio(R, file, a0, a1) {
  const b64 = await R.eval(([a, b]) => window.__vt.finish(a, b), [a0, a1]);
  if (b64) fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  return !!b64;
}

module.exports = { open, record, audio, ROOT };
