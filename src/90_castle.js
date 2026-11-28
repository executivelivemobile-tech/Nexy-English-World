/* ============================== O CASTELO DO REI DO SILÊNCIO · ASK! (a 4ª Lei, o gancho, a ponte, as portas) ==============================
   Castle guarda a 4ª LEI DAS PALAVRAS: toda pergunta pede uma resposta, e o que responde não pode mentir. A pergunta
   certa (Sentence 'ask' → Castle.ask) faz a coisa falar (um balão sobre ela, na voz antiga das portas) e mostrar o que é:
   o portão diz YES, YOU CAN e a ponte levadiça desce; a porta de verdade diz YES, I AM e abre; o mímico diz NO, I AM NOT
   e pula para fora. Uma frase que não é pergunta (YOU ARE A DOOR?) deixa a coisa calada ('silent') e a Echo explica.
   Hook é o GANCHO DA PERGUNTA (a Echo vira um "?"): E / RB / HOOK prende numa argola (balanço de pêndulo: ← → balançam,
   ↑ ↓ sobem e descem na corda, pular solta com impulso) ou puxa uma palavra de pedra (ela troca de lugar com a da
   esquerda: a frase IT IS A BRIDGE vira a pergunta IS IT A BRIDGE? e só então vira chão; no fim dela nasce um "?" de
   argola). Visual novo: a montanha na tempestade (vento que empurra, raios), o castelo com antenas que espalham o
   silêncio, o salão com vitrais que são telas e as palavras roubadas passando nelas. */
const Castle = {
  flags: {}, bubbles: [], realDoor: 0, forceDoor: null, gustK: 0, flash: 0, boltT: 5, bolt: null, lastPh: 0,
  reset() { this.flags = {}; this.bubbles = []; this.gustK = 0; this.flash = 0; this.boltT = 5; this.bolt = null; this.hasKey = false; this.noiseT = 0; Hook.reset(); King.reset(); },
  active() { return !!(World.level && World.level.bg === 'castle'); },
  // a porta de verdade do salão é sorteada a cada visita (não dá para decorar: é preciso perguntar)
  setup(level) {
    this.flags = {}; this.bubbles = []; this.realDoor = this.forceDoor != null ? this.forceDoor : Math.floor(Math.random() * 4);
    const spots = Object.keys(level.keySpots || {}); this.keySpot = this.forceKey || spots[Math.floor(Math.random() * spots.length)] || null; this.hasKey = false;
    this.setup3();   // a sala das lembranças: onde está a caixinha de música
  },
  enter(viaTransition) {
    if (Game.noIntro) return;
    if (!Save.data.met.castle) setTimeout(() => { if (Game.state === 'play' && World.level.id === 'castle' && !Game.scene()) CastleIntro.start(); }, viaTransition ? 0 : 50);
    else Game.later(1.2, () => Echo.talk(ECHO.lines.castle));
  },
  inside(x) { const c = x / TS; return (World.level.inside || []).some(([a, b]) => c >= a && c < b + 1); },
  // o vento da ponte levadiça: ciclo de 7 s no relógio da simulação. 0 calmo · 1 aviso (a chuva entorta) · 2 rajada
  windPhase() { const t = Game.simTime % 7; return t < 4.6 ? 0 : t < 5.4 ? 1 : 2; },
  windAt(x) { const w = World.level.wind; if (!w) return false; const c = x / TS; return c >= w.c0 && c < w.c1 + 1; },
  respawn() { Hook.reset(); this.bubbles = []; King.respawn(); },
  update(dt) {
    if (!this.active()) return;
    // a rajada empurra para trás (para longe do castelo): no ar e na corda bem mais que no chão
    const ph = this.windPhase(), inW = this.windAt(P.cx) && !this.inside(P.cx);
    this.gustK = approach(this.gustK, ph === 2 ? 1 : ph === 1 ? 0.3 : 0, dt * 3);
    if (ph !== this.lastPh) { if (ph === 1 && inW) SFX.dash(); this.lastPh = ph; }
    if (inW && this.gustK > 0.35 && !P.dead && Game.state === 'play') {
      if (Hook.state === 'swing') P.vx -= 300 * this.gustK * dt;
      else if (!P.onGround) P.vx -= 260 * this.gustK * dt;
      else World.move(P, -55 * this.gustK * dt, 0);
      if (!this.flags.wind && Game.echoBorn && !Echo.line) { this.flags.wind = true; Echo.talk(ECHO.lines.wind); }
    }
    // os raios (no tempo da simulação): o clarão entra também pelos vitrais do salão
    this.flash = Math.max(0, this.flash - dt * 2.6);
    this.boltT -= dt;
    if (this.boltT <= 0) {
      this.boltT = 7 + City.hash(Math.floor(Game.simTime), 7) * 6; this.flash = 1;
      this.bolt = { x: 120 + City.hash(Math.floor(Game.simTime), 3) * 720, seed: Math.floor(Game.simTime * 13) };
      SFX.thunder();
    }
    for (const b of this.bubbles) if (b.live) b.t += dt;
    this.bubbles = this.bubbles.filter(b => !b.live || b.t < b.dur);
    // a Echo apresenta as coisas uma vez por partida
    const c = P.cx / TS;
    if (Game.echoBorn && !Echo.line && !P.dead) {
      if (!this.flags.row && c > 41 && c < 48) { this.flags.row = true; Echo.talk(ECHO.lines.row); }
      else if (!this.flags.doors && c > 89 && c < 120) { this.flags.doors = true; Echo.talk(ECHO.lines.doors); }
      else if (!this.flags.gallery && c > 160 && c < 170 && !this.hasKey) { this.flags.gallery = true; Echo.talk(ECHO.lines.gallery); }
      else if (!this.flags.library && c > 211 && c < 220) { this.flags.library = true; Echo.talk(ECHO.lines.library); }
      else if (!this.flags.row2 && c > 258 && c < 275) { this.flags.row2 = true; Echo.talk(ECHO.lines.row2); }
      else if (!this.flags.soon && c > 287) { this.flags.soon = true; Echo.talk(ECHO.lines.soon); }
    }
    this.update2(dt);
  },

  /* ---------- a 4ª Lei: a pergunta certa obriga a coisa a responder (e a resposta é a verdade) ---------- */
  ask(d, r) {
    this.learn(d.def);
    if (r.target === 'gate') {
      const br = Ents.list.find(e => e.type === 'drawbridge'); if (!br) return;
      const f = Ents.types.drawbridge.face(br); br.talk = 3; Cam.focusX = f.x - 2 * TS; Cam.focusT = 3.4;
      this.say(f.x, f.y - 52, r.reply, { col: 'c' });
      Game.later(1.3, () => Ents.types.drawbridge.lower(br));
    } else if (r.target === 'door') this.doorAnswer(d);
    else if (r.target === 'portrait') this.portraitAnswer(d);
    else if (r.target === 'king' && d.id === 'king') this.kingAnswer(d, r);
    else if (r.target === 'king') King.answer(d, r);   // o atril do trono: o castelo responde pelo Rei
    else if (r.target === 'memory') this.memoryAnswer(d, r);   // a sala das lembranças: o espelho diz YES ou NO
  },
  // a frase não é uma pergunta (ou é outra pergunta): a coisa fica calada (…); a Echo explica (Sentence.enact → tip)
  silent(d) {
    const p = this.speaker(d); if (d.ent) { d.ent.shake = 0.8; d.ent.talk = 0; }
    this.say(p.x, p.y, { en: '…', pt: '' }, { voice: false, dur: 1.6, col: 'w' }); SFX.thud();
  },
  // outra resposta (engraçada, mas verdadeira): ARE I A DOOR? → NO! YOU ARE NEXY!
  reply(d, r) { const p = this.speaker(d); if (d.ent) d.ent.talk = 2.4; this.say(p.x, p.y, r.reply, { col: 'm' }); },
  speaker(d) {
    if (d.ent && d.ent.type === 'castledoor') return { x: d.ent.x + d.ent.w / 2, y: d.ent.y - 10 };
    if (d.ent && d.ent.opts.look === 'portrait') return { x: d.ent.x + 16, y: d.ent.y - 260 };
    if (d.ent && d.ent.type === 'thing') { const m = this.mirrorPos(); return m; }
    if (d.id === 'throne' && King.ent) { const e = King.ent; return { x: e.cx, y: e.cy - 70 * e.scale - 20 }; }
    const br = d.id === 'gate' && Ents.list.find(e => e.type === 'drawbridge');
    if (br) { const f = Ents.types.drawbridge.face(br); Cam.focusX = f.x - 2 * TS; Cam.focusT = 2.2; return { x: f.x, y: f.y - 52 }; }
    return { x: d.x + 16, y: d.y - 70 };
  },
  doorAnswer(d) {
    const e = d.ent; if (!e || e.state !== 'shut') return;
    e.talk = 2.4;
    if (e.opts.i === this.realDoor) {
      this.say(e.x + e.w / 2, e.y - 10, { en: 'Yes, I am.', pt: 'Sim, sou. (Uma porta de verdade.)' }, { col: 'c' });
      Game.later(1.1, () => { e.state = 'open'; SFX.doorOpen(); Game.shake(2); Hints.mark('hallopen'); FX.burst(e.x + e.w / 2, e.y + e.h / 2, 30, 'c', 200, { life: 0.8, g: 0 }); if (Game.echoBorn) Game.later(0.5, () => Echo.talk(ECHO.lines.realDoor)); });
    } else {
      this.say(e.x + e.w / 2, e.y - 10, { en: 'No, I am not!', pt: 'Não, não sou! (Era um mímico.)' }, { col: 'm', pitch: 1.12 });
      Game.later(1.1, () => this.mimicOut(e, d));
    }
  },
  mimicOut(e, d) {
    if (e.state !== 'shut') return;
    e.state = 'gone'; delete World.doors[d.id];
    Ents.spawn('mimic', { x: e.x + e.w / 2 - 22, y: e.y + e.h - 46, dir: P.cx < e.x + e.w / 2 ? -1 : 1 });
    SFX.roar(); Game.shake(4); FX.burst(e.x + e.w / 2, e.y + e.h / 2, 34, 'm', 260, { life: 0.8, g: 300 });
    if (!this.flags.mimic && Game.echoBorn) { this.flags.mimic = true; Game.later(0.4, () => Echo.talk(ECHO.lines.mimic)); }
  },
  // a porta que abriu: ↑ entra (a íris fecha e abre no corredor do outro lado)
  useDoor(d) {
    const e = d.ent; if (!e || e.type !== 'castledoor' || e.state !== 'open') return false;
    const to = World.level.warp; SFX.doorOpen(); Hook.reset();
    Game.iris(() => { NEXY.teleport(to.c, to.r); Echo.x = P.cx - 26; Echo.y = P.y - 10; Echo.px = Echo.x; Echo.py = Echo.y; Game.state = 'play'; Game.clearInput(); });
    return true;
  },
  // as palavras escritas (o portão, as portas) entram no que a Nexy já viu e no Grimório
  learn(def) {
    const toks = def.mold.concat(def.inscription.replace(/[.,?!]/g, ' ').split(/\s+/));
    for (const t of toks) if (WORDS[t]) { if (!Game.wordsSeen.has(t)) { Game.wordsSeen.add(t); Game.learnedOrder.push(t); } Game.grimoireWord(t, def.inscription); }
  },
  // um balão sobre a coisa que fala (aparece quando a voz começa, como o da Echo). col: c ciano (sim) · m magenta (não) · w calada
  say(x, y, line, o = {}) {
    const b = { x, y, line, t: 0, dur: o.dur || Math.max(2.8, line.en.length * 0.09 + 1.6) + (o.listen ? 1.6 : 0), col: o.col || 'c', live: false, listen: o.listen ? 1.6 : 0 };
    this.bubbles.push(b);
    if (o.voice === false || !Voice.say(line.en, 'door', { pitch: o.pitch || 0.94, onStart: () => { b.live = true; } })) b.live = true;
    setTimeout(() => { b.live = true; }, 2600);   // a fila de vozes demorou demais: mostra assim mesmo
    return b;
  },
  drawBubbles(ctx, camX, camY) {
    for (const b of this.bubbles) {
      if (!b.live) continue;
      const k = Math.min(1, b.t * 5, (b.dur - b.t) * 4); if (k <= 0) continue;
      const glow = b.col === 'm' ? 'rgba(217,70,239,0.95)' : b.col === 'w' ? 'rgba(255,255,255,0.5)' : 'rgba(34,211,238,0.95)';
      // escutar primeiro: a resposta do retrato só aparece escrita um instante depois da voz (com legendas, na hora)
      const hear = b.listen && b.t < b.listen && !Save.data.assist.subtitles && Voice.enabled && !AudioSys.muted;
      const en = R.text(hear ? '((( · · · )))' : b.line.en, '800 14px Orbitron, Inter, sans-serif', '#ffffff', glow, 8), pt = b.line.pt && !hear ? R.text(b.line.pt, '400 11px Inter, sans-serif', wa(0.72), null, 0) : null;
      const w = Math.max(en.w, pt ? pt.w : 0) + 8, h = pt ? 48 : 34, x = clamp(b.x - camX, w / 2 + 8, CFG.VIEW_W - w / 2 - 8), y = b.y - camY - h / 2 - 8;
      ctx.save(); ctx.globalAlpha = k;
      rrect(ctx, x - w / 2, y - h / 2, w, h, 12); ctx.fillStyle = 'rgba(4,3,8,0.88)'; ctx.fill(); ctx.strokeStyle = glow; ctx.lineWidth = 1.2; ctx.stroke();
      const tx = clamp(b.x - camX, x - w / 2 + 14, x + w / 2 - 14);
      ctx.beginPath(); ctx.moveTo(tx - 6, y + h / 2); ctx.lineTo(tx, y + h / 2 + 9); ctx.lineTo(tx + 6, y + h / 2); ctx.fillStyle = 'rgba(4,3,8,0.88)'; ctx.fill();
      ctx.restore();
      R.draw(en, x, y - (pt ? 8 : 0), 1 + 0.06 * Math.max(0, 1 - b.t * 3), k); if (pt) R.draw(pt, x, y + 12, 1, k);
    }
  },

  /* ---------- a pedra do castelo: blocos grandes de pedra escura com um tom violeta, a borda de cima em ciano ---------- */
  drawSolid(x, c, r, x0, y0) {
    const W = World, S = (cc, rr) => { const t = W.type(cc, rr); return t === T.SOLID || t === T.FAKE; };
    const up = r > 0 && S(c, r - 1), dn = r < W.h - 1 && S(c, r + 1), lf = S(c - 1, r), rt = S(c + 1, r), h = City.hash(c, r);
    const tone = 9 + Math.floor(City.hash(Math.floor(c / 2), r) * 5);
    x.fillStyle = `rgb(${tone + 2},${tone},${tone + 9})`; x.fillRect(x0 - (lf ? 0.5 : 0), y0 - (up ? 0.5 : 0), TS + (lf ? 0.5 : 0) + (rt ? 0.5 : 0), TS + (up ? 0.5 : 0) + (dn ? 0.5 : 0));
    // pedras de dois blocos de largura, juntas desencontradas a cada fileira, com um chanfro de luz
    const joint = (c + r) % 2 === 0;
    x.beginPath(); x.moveTo(x0, y0 + 0.5); x.lineTo(x0 + TS, y0 + 0.5); if (joint) { x.moveTo(x0 + 0.5, y0); x.lineTo(x0 + 0.5, y0 + TS); }
    x.strokeStyle = 'rgba(0,0,0,0.65)'; x.lineWidth = 1; x.stroke();
    x.beginPath(); x.moveTo(x0 + (joint ? 2 : 0), y0 + 2.5); x.lineTo(x0 + TS, y0 + 2.5); x.strokeStyle = 'rgba(196,181,253,0.045)'; x.stroke();
    if (h > 0.93) { x.beginPath(); x.moveTo(x0 + 8, y0 + 6); x.lineTo(x0 + 14, y0 + 15); x.lineTo(x0 + 11, y0 + 24); x.strokeStyle = 'rgba(0,0,0,0.55)'; x.stroke(); }
    else if (h < 0.05) { x.fillStyle = 'rgba(167,139,250,0.06)'; x.fillRect(x0 + 4, y0 + 6, 10, 10); }
    if (!up) {
      const g = x.createLinearGradient(0, y0, 0, y0 + 20); g.addColorStop(0, ca(0.12)); g.addColorStop(1, ca(0));
      x.fillStyle = g; x.fillRect(x0, y0, TS, 20);
      x.beginPath(); x.moveTo(x0 - (lf ? 1 : 0), y0 + 0.5); x.lineTo(x0 + TS + (rt ? 1 : 0), y0 + 0.5); x.strokeStyle = ca(0.62); x.stroke();
      x.beginPath(); x.moveTo(x0, y0 + 4.5); x.lineTo(x0 + TS, y0 + 4.5); x.strokeStyle = VIOLET(0.08); x.stroke();
    }
    if (!dn) {
      const g = x.createLinearGradient(0, y0 + TS, 0, y0 + TS - 12); g.addColorStop(0, VIOLET(0.14)); g.addColorStop(1, VIOLET(0));
      x.fillStyle = g; x.fillRect(x0, y0 + TS - 12, TS, 12);
    }
    if (!lf) { x.beginPath(); x.moveTo(x0 + 0.5, y0); x.lineTo(x0 + 0.5, y0 + TS); x.strokeStyle = wa(0.09); x.stroke(); }
    if (!rt) { x.beginPath(); x.moveTo(x0 + TS - 0.5, y0); x.lineTo(x0 + TS - 0.5, y0 + TS); x.strokeStyle = wa(0.09); x.stroke(); }
  },

  /* ---------- o ATRIL das perguntas (pedestal look 'ask'): um livro aberto e um "?" de luz em cima ---------- */
  drawLectern(ctx, x, y, t) {
    const cx = x + 16, p = 0.5 + 0.5 * Math.sin(t * 2.2);
    R.draw(R.glow('m', 40), cx, y - 22, 1.1, 0.25 + 0.15 * p, true);
    ctx.beginPath(); ctx.moveTo(cx - 6, y + 32); ctx.lineTo(cx - 3, y + 6); ctx.lineTo(cx + 3, y + 6); ctx.lineTo(cx + 6, y + 32); ctx.closePath();
    ctx.fillStyle = '#0d0b12'; ctx.fill(); ctx.strokeStyle = wa(0.16); ctx.lineWidth = 1; ctx.stroke();
    rrect(ctx, cx - 12, y + 28, 24, 4, 2); ctx.fillStyle = '#100d15'; ctx.fill(); ctx.strokeStyle = VIOLET(0.4); ctx.stroke();
    // o livro aberto, inclinado
    ctx.save(); ctx.translate(cx, y + 4); ctx.rotate(-0.08);
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.quadraticCurveTo(-8, -5, 0, -1); ctx.quadraticCurveTo(8, -5, 16, 0); ctx.lineTo(16, 5); ctx.quadraticCurveTo(8, 0, 0, 4); ctx.quadraticCurveTo(-8, 0, -16, 5); ctx.closePath();
    ctx.fillStyle = 'rgba(30,24,40,0.95)'; ctx.fill(); ctx.strokeStyle = ca(0.55); ctx.stroke();
    ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(-13, 1 + i * 1.3); ctx.lineTo(-3, 1.6 + i * 1.3); ctx.moveTo(3, 1.6 + i * 1.3); ctx.lineTo(13, 1 + i * 1.3); } ctx.strokeStyle = ca(0.25); ctx.stroke();
    ctx.restore();
    const qy = y - 20 + Math.sin(t * 2) * 3;
    R.draw(R.text('?', '900 26px Orbitron, Inter, sans-serif', '#ffffff', 'rgba(217,70,239,1)', 12), cx, qy, 1 + 0.05 * p, 0.85 + 0.15 * p);
  },

  /* ---------- enfeites (decor): os do Forte valem aqui também; os novos são do castelo ---------- */
  drawDecor(ctx, e, x, y) {
    const o = e.opts, k = o.kind, time = Game.time;
    if (k === 'statue') {
      // estátua muda: uma figura encapuzada com a mão sobre a boca
      const cx = x + 16, by = y + 5 * TS;
      R.draw(Fort.glowV(48), cx, by - 70, 1.2, 0.18, true);
      rrect(ctx, cx - 18, by - 20, 36, 20, 2); ctx.fillStyle = '#0f0c14'; ctx.fill(); ctx.strokeStyle = wa(0.12); ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 14, by - 20); ctx.quadraticCurveTo(cx - 16, by - 92, cx, by - 120); ctx.quadraticCurveTo(cx + 16, by - 92, cx + 14, by - 20); ctx.closePath();
      ctx.fillStyle = '#121017'; ctx.fill(); ctx.strokeStyle = VIOLET(0.32); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, by - 100, 8, 10, 0, 0, Math.PI * 2); ctx.fillStyle = '#07060a'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 10, by - 70); ctx.quadraticCurveTo(cx - 4, by - 86, cx + 2, by - 94); ctx.lineTo(cx + 7, by - 93); ctx.strokeStyle = VIOLET(0.5); ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineCap = 'butt';
      R.draw(R.glow('c', 8), cx - 3, by - 102, 1, 0.3 + 0.2 * Math.sin(time * 1.3 + e.c), true); R.draw(R.glow('c', 8), cx + 3, by - 102, 1, 0.3 + 0.2 * Math.sin(time * 1.3 + e.c), true);
      if (this.flash > 0.3) { ctx.save(); ctx.globalAlpha = this.flash * 0.4; ctx.fillStyle = '#fff'; ctx.fillRect(cx - 14, by - 118, 28, 96); ctx.restore(); }
    } else if (k === 'arch') {
      // a grande entrada do salão: arco gótico com o vão aceso
      const w = o.w * TS, h = o.h * TS;
      R.draw(R.glow('c', 64), x + w / 2, y + h * 0.6, w / 50, 0.22, true);
      ogivePath(ctx, x, y, w, h); ctx.strokeStyle = VIOLET(0.5); ctx.lineWidth = 3; ctx.stroke();
      ogivePath(ctx, x + 8, y + 10, w - 16, h - 10); ctx.strokeStyle = ca(0.3); ctx.lineWidth = 1; ctx.stroke();
      R.draw(R.text('?', '900 16px Orbitron, Inter, sans-serif', '#ffffff', 'rgba(217,70,239,1)', 8), x + w / 2, y + 22, 1, 0.8);
    } else if (k === 'screen') {
      // vitral que é uma tela: os vidros coloridos e as palavras roubadas da cidade passando, falhando
      const w = o.w * TS, h = o.h * TS, fl = this.flash;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const sh = ctx.createLinearGradient(0, y, 0, y + h + 6 * TS); sh.addColorStop(0, `rgba(196,181,253,${(0.06 + fl * 0.25).toFixed(3)})`); sh.addColorStop(1, 'rgba(196,181,253,0)');
      ctx.beginPath(); ctx.moveTo(x + 6, y + h * 0.5); ctx.lineTo(x + w - 6, y + h * 0.5); ctx.lineTo(x + w + 2.5 * TS, y + h + 6 * TS); ctx.lineTo(x + TS, y + h + 6 * TS); ctx.closePath(); ctx.fillStyle = sh; ctx.fill();
      ctx.restore();
      ogivePath(ctx, x, y, w, h); ctx.fillStyle = '#05040a'; ctx.fill(); ctx.strokeStyle = wa(0.2); ctx.lineWidth = 2; ctx.stroke();
      ctx.save(); ogivePath(ctx, x + 4, y + 4, w - 8, h - 6); ctx.clip();
      const cols = Fort.WIN[(e.c + e.r) % 4], cw = (w - 8) / 3;
      for (let row = 0; row * 18 < h; row++) for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.2 + 0.1 * Math.sin(time + i + row) + fl * 0.4; ctx.fillStyle = cols[(i + row) % 4]; ctx.fillRect(x + 4 + i * cw + 1, y + 4 + row * 18 + 1, cw - 2, 16); }
      ctx.globalAlpha = 1;
      const words = ['HELLO', 'FRIEND', 'LIGHT', 'YES', 'HOME', 'LOVE', 'WE', 'SING'], sp = (time * 22 + e.c * 40) % (h + 40);
      for (let i = 0; i < 3; i++) {
        const yy = y + h + 20 - ((sp + i * (h + 40) / 3) % (h + 40)), wd = words[(Math.floor(time * 0.3) + i + e.c) % words.length], glitch = Math.sin(time * 9 + i * 3) > 0.85;
        R.draw(R.text(wd, '800 9px Orbitron, Inter, sans-serif', glitch ? 'rgba(240,171,252,0.9)' : ca(0.75), null, 0), x + w / 2 + (glitch ? 3 : 0), yy, 1, 0.8);
      }
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(x + w / 2, y + 6); ctx.lineTo(x + w / 2, y + h); ctx.strokeStyle = 'rgba(8,6,12,0.95)'; ctx.lineWidth = 2.5; ctx.stroke();
    } else if (k === 'portrait') {
      // um retrato antigo: a moldura dourada, o rosto pintado e a boca apagada (o Rei levou a voz de todos)
      const w = o.w * TS, h = o.h * TS, cx = x + w / 2;
      rrect(ctx, x, y, w, h, 3); ctx.fillStyle = '#0b0910'; ctx.fill(); ctx.strokeStyle = AMBER(0.55); ctx.lineWidth = 3; ctx.stroke();
      rrect(ctx, x + 7, y + 7, w - 14, h - 14, 2); ctx.strokeStyle = AMBER(0.2); ctx.lineWidth = 1; ctx.stroke();
      const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(76,29,149,0.35)'); g.addColorStop(1, 'rgba(15,10,25,0.6)'); ctx.fillStyle = g; ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
      ctx.beginPath(); ctx.ellipse(cx, y + h * 0.42, 13, 16, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(40,32,54,0.95)'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 26, y + h - 9); ctx.quadraticCurveTo(cx, y + h * 0.6, cx + 26, y + h - 9); ctx.fillStyle = 'rgba(40,32,54,0.95)'; ctx.fill();
      const look = clamp((P.cx - (e.x + w / 2)) / 300, -1, 1) * 2;   // os olhos seguem a Nexy
      for (const s of [-5, 5]) { ctx.beginPath(); ctx.arc(cx + s + look, y + h * 0.4, 1.6, 0, Math.PI * 2); ctx.fillStyle = ca(0.8); ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(cx - 6, y + h * 0.52); ctx.lineTo(cx + 6, y + h * 0.52); ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.lineWidth = 3; ctx.stroke();
    } else if (k === 'sealed') {
      // a porta da galeria, presa por correntes (abre na próxima entrega)
      const w = o.w * TS, h = o.h * TS;
      ogivePath(ctx, x, y, w, h); ctx.fillStyle = '#0b0910'; ctx.fill(); ctx.strokeStyle = VIOLET(0.55); ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + w / 2, y + 16); ctx.lineTo(x + w / 2, y + h); ctx.strokeStyle = wa(0.12); ctx.lineWidth = 1; ctx.stroke();
      ctx.strokeStyle = 'rgba(205,195,220,0.45)'; ctx.lineWidth = 2;
      for (const s of [1, -1]) { ctx.beginPath(); for (let i = 0; i <= 10; i++) { const px = x + 6 + (w - 12) * i / 10, py = y + h * 0.35 + s * (i - 5) * 9; ctx.moveTo(px + 3, py); ctx.ellipse(px, py, 3, 2, 0, 0, Math.PI * 2); } ctx.stroke(); }
      rrect(ctx, x + w / 2 - 9, y + h * 0.35 - 7, 18, 16, 3); ctx.fillStyle = '#18141f'; ctx.fill(); ctx.strokeStyle = AMBER(0.6); ctx.stroke();
      R.draw(R.text('THE GALLERY', '800 9px Orbitron, Inter, sans-serif', AMBER(0.9), null, 0), x + w / 2, y + h * 0.7, 1, 0.9);
    } else if (!this.drawDecor2(ctx, e, x, y) && !this.drawDecor3(ctx, e, x, y)) Fort.drawDecor(ctx, e, x, y);
  },
};

/* ============================== O GANCHO DA PERGUNTA (a Echo vira um "?") ==============================
   Estados: null · 'fly' (o gancho voando até o alvo, 0,12 s) · 'swing' (pendurada) · 'pull' (puxando uma palavra).
   Na corda, o passo da Nexy (P.update) troca a corrida e a gravidade por Hook.drive, e Hook.after segura a corda. */
const Hook = {
  state: null, ax: 0, ay: 0, L: 0, target: null, flyT: 0, best: null, cool: 0,
  RANGE: 256, MINL: 40,
  reset() { this.state = null; this.target = null; this.best = null; this.cool = 0; this.flyT = 0; },
  available() { return !!(World.level && World.level.hook) && Game.echoBorn && !Echo.hidden; },   // o Rei levou a Echo: sem gancho
  hand() { return { x: P.cx + P.facing * 6, y: P.y + 14 }; },
  point(e) { return e.hookAt ? e.hookAt : { x: e.x + e.w / 2, y: e.y + e.h / 2 }; },
  // o alvo: o mais perto dentro do alcance, de preferência à frente; argolas só acima da mão. No ar, a argola ganha da
  // pedra (quem pula quer balançar); no chão, embaixo de uma pedra, a pedra de cima ganha (é ela que se quer puxar)
  pick() {
    const h = this.hand(), air = !P.onGround, swing = this.state === 'swing'; let best = null, bs = 1e9;
    for (const e of Ents.list) {
      if (e.dead || !e.hook || (e.hook === 'stone' && (e.row.solved || swing)) || (e.appear != null && e.appear < 1) || (swing && e === this.target)) continue;
      const p = this.point(e), dx = p.x - h.x, dy = p.y - h.y, d = Math.hypot(dx, dy), range = e.hook === 'stone' ? 320 : this.RANGE;
      if (d > range || (e.hook !== 'stone' && dy > 24)) continue;
      // atrás da Nexy só perde se estiver mesmo atrás (uma pedra quase em cima da cabeça não está atrás)
      const s = (dx * P.facing < -Math.max(24, Math.abs(dy) * 0.5) ? d * 1.8 : d) + (air && e.hook === 'stone' ? 600 : 0);
      if (s < bs) { bs = s; best = e; }
    }
    return best;
  },
  fire() {
    if (!this.available() || P.dead || Game.state !== 'play' || P.held || P.form) return false;
    // pendurada: se outra argola está ao alcance, o gancho pula direto para ela (de argola em argola); senão, solta
    if (this.state === 'swing') { const n = this.pick(); if (n) { this.target = n; const p = this.point(n); this.ax = p.x; this.ay = p.y; this.latch(); return true; } this.release(false); return true; }
    if (this.state || this.cool > 0) return false;
    const t = this.pick();
    if (!t) { SFX.thud(); return false; }
    this.target = t; this.state = 'fly'; this.flyT = 0;
    const p = this.point(t); this.ax = p.x; this.ay = p.y;
    SFX.zap(); Hints.mark('hook');
    return true;
  },
  update(dt) {
    if (this.cool > 0) this.cool -= dt;
    this.best = this.available() && (!this.state || this.state === 'swing') && !P.dead && Game.state === 'play' ? this.pick() : null;
    if (this.state === 'fly') {
      if (!this.target || this.target.dead || P.dead) return this.reset();
      const p = this.point(this.target); this.ax = p.x; this.ay = p.y;
      this.flyT += dt; if (this.flyT >= 0.12) this.latch();
    } else if (this.state === 'pull') { this.flyT += dt; if (this.flyT > 0.3) { this.state = null; this.target = null; this.cool = 0.15; } }
    else if (this.state === 'swing') {
      if (P.dead || !this.target || this.target.dead) return this.reset();
      const p = this.point(this.target); this.ax = p.x; this.ay = p.y;
      if (P.onGround) this.release(false);   // os pés tocaram o chão: solta a corda
    }
  },
  latch() {
    const t = this.target;
    if (t.hook === 'stone') { this.state = 'pull'; this.flyT = 0; SFX.clang(); Ents.types.wordstone.pull(t); return; }
    const d = Math.hypot(P.cx - this.ax, P.cy - this.ay);
    this.state = 'swing'; this.L = clamp(d - (P.onGround ? 36 : 0), this.MINL, this.RANGE);
    if (Ents.types[t.type].onHook) Ents.types[t.type].onHook(t);   // a luminária da galeria balança e solta o que estava nela
    P.onGround = false; P.usedDouble = false; P.spinning = false; P.combo = 0; P.crouch && P.setCrouch(false);
    SFX.clang(); FX.burst(this.ax, this.ay, 14, 'm', 160, { life: 0.4, g: 0 });
    if (!Castle.flags.climbTip && Game.echoBorn) { Castle.flags.climbTip = true; Game.later(0.5, () => Echo.talk(ECHO.lines.hookClimb)); }
  },
  // pendurada: gravidade, balanço (← →, só abaixo da argola), corda (↑ sobe, ↓ desce). Pular solta com impulso.
  drive(dt, dir) {
    const I = Input;
    if (Game.simTime - I.pressedAt.jump <= CFG.BUFFER || Game.simTime - I.pressedAt.spin <= CFG.BUFFER) { I.pressedAt.jump = -1; I.pressedAt.spin = -1; return this.release(true); }
    if (I.get('up')) this.L = Math.max(this.MINL, this.L - 170 * dt);
    else if (I.get('down')) this.L = Math.min(this.RANGE, this.L + 170 * dt);
    P.vy = Math.min(P.vy + 1500 * dt, CFG.MAX_FALL);
    if (dir && P.cy > this.ay - 10) P.vx += dir * 560 * dt;
    P.vx *= 1 - 0.25 * dt;
    const sp = Math.hypot(P.vx, P.vy); if (sp > 760) { P.vx *= 760 / sp; P.vy *= 760 / sp; }
  },
  // depois do passo: a corda segura (a Nexy volta ao círculo e a velocidade para fora da corda some)
  after() {
    if (this.state !== 'swing') return;
    const dx = P.cx - this.ax, dy = P.cy - this.ay, d = Math.hypot(dx, dy) || 1;
    if (d <= this.L) return;
    const k = this.L / d;
    World.move(P, this.ax + dx * k - P.cx, 0); World.move(P, 0, this.ay + dy * k - P.cy);
    const ux = dx / d, uy = dy / d, vr = P.vx * ux + P.vy * uy;
    if (vr > 0) { P.vx -= vr * ux; P.vy -= vr * uy; }
  },
  release(jump) {
    const was = this.state === 'swing';
    this.state = null; this.target = null; this.cool = 0.2;
    if (!was) return;
    if (jump) { P.vy = Math.min(P.vy * 0.6, 0) - 500; P.lockRise = false; P.jumpedSinceGround = true; P.pushK = 1; SFX.jump(); FX.burst(P.cx, P.y + 10, 10, 'm', 140, { life: 0.4, g: 0 }); }
    P.usedDouble = false;   // depois de soltar, o pulo duplo (o Selo) ainda vale
  },
  draw(ctx, camX, camY, a) {
    // o alvo do gancho: um aro tracejado e a tecla
    if (this.best && this.best !== this.target && !Game.scene()) {
      const p = this.point(this.best), x = p.x - camX, y = p.y - camY, t = Game.time;
      ctx.save(); ctx.setLineDash([4, 4]); ctx.lineDashOffset = -t * 20; ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(240,171,252,0.8)'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
      const key = document.body.classList.contains('touch') ? 'HOOK' : Input.padSeen ? 'RB' : 'E';
      R.draw(R.text(key, '700 9px Orbitron, Inter, sans-serif', '#ffffff', 'rgba(217,70,239,0.9)', 5), x, y - 28, 1, 0.9);
    }
    if (!this.state) return;
    const hx = lerp(P.px, P.x, a) + P.w / 2 + P.facing * 6 - camX, hy = lerp(P.py, P.y, a) + 14 - camY;
    let tx = this.ax - camX, ty = this.ay - camY;
    if (this.state === 'fly') { const k = clamp(this.flyT / 0.12, 0, 1); tx = lerp(hx, tx, k); ty = lerp(hy, ty, k); }
    else if (this.state === 'pull') { const k = 1 - clamp(this.flyT / 0.3, 0, 1); tx = lerp(hx, tx, k); ty = lerp(hy, ty, k); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.strokeStyle = 'rgba(217,70,239,0.35)'; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.strokeStyle = 'rgba(250,232,255,0.95)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
    R.draw(R.glow('m', 20), tx, ty, 1, 0.8, true);
    R.draw(R.text('?', '900 18px Orbitron, Inter, sans-serif', '#ffffff', 'rgba(217,70,239,1)', 8), tx, ty - 2, 1, 1);
  },
};

/* ============================== PEÇAS DO CASTELO ============================== */
// ARGOLA de ferro presa numa corrente (o gancho prende nela). q = o "?" que nasce no fim de uma pergunta de pedra.
Ents.reg('ring', {
  layer: 'mid',
  init(e) {
    e.w = 22; e.h = 22; e.hook = 'ring'; e.q = !!(e.opts && e.opts.q);
    if (e.c != null) { e.x = e.c * TS + TS / 2 - 11; e.y = e.r * TS + TS / 2 - 11; }
    if (e.q) e.appear = 0;
    // até onde vai a corrente (até a pedra de cima, ou 7 blocos)
    let rr = Math.floor(e.y / TS) - 1, n = 0; while (rr >= 0 && n < 7 && World.type(Math.floor((e.x + 11) / TS), rr) === T.AIR) { rr--; n++; }
    e.chain = (n + (rr >= 0 ? 0.5 : 1)) * TS;
  },
  update(e, dt) { if (e.appear != null && e.appear < 1) e.appear = Math.min(1, e.appear + dt * 1.6); },
  draw(ctx, e, x, y) {
    const cx = x + 11, cy = y + 11, t = e.t, k = e.appear == null ? 1 : P.easeBack(e.appear), on = Hook.target === e;
    if (e.q) {
      R.draw(R.glow('m', 44), cx, cy, 1.2 * k, 0.4 + 0.2 * Math.sin(t * 3), true);
      R.draw(R.text('?', '900 34px Orbitron, Inter, sans-serif', '#ffffff', 'rgba(217,70,239,1)', 14), cx, cy - 2, k, 1);
      return;
    }
    ctx.strokeStyle = 'rgba(205,195,220,0.32)'; ctx.lineWidth = 1.4;
    for (let yy = 0; yy < e.chain; yy += 9) { ctx.beginPath(); ctx.ellipse(cx, cy - 12 - yy, (yy / 9) % 2 ? 1.5 : 3.4, 4.6, 0, 0, Math.PI * 2); ctx.stroke(); }
    R.draw(R.glow('c', 24), cx, cy, 1, (on ? 0.7 : 0.3) + 0.1 * Math.sin(t * 2.4), true);
    ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.strokeStyle = '#0d0b12'; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.strokeStyle = on ? 'rgba(240,171,252,0.95)' : ca(0.75); ctx.lineWidth = 1.6; ctx.stroke();
  },
});

// A PONTE LEVADIÇA: presa na guarita (dobradiça à direita). Levantada, fecha a frente do portão; quando o portão responde
// YES, YOU CAN, ela cai devagar e depois de uma vez (impacto, poeira) e vira chão. O rosto de pedra do portão fica em cima.
Ents.reg('drawbridge', {
  layer: 'back',
  init(e) {
    e.len = (e.opts.len || 17) * TS; e.hx = (e.c + 1) * TS; e.hy = e.r * TS; e.ang = Math.PI / 2; e.av = 0; e.state = 'up';
    e.x = e.hx - e.len; e.y = e.hy; e.w = e.len; e.h = 14; e.plat = false; e.dx = 0; e.dy = 0; e.talk = 0; e.shake = 0;
    this.wall(e, true);
  },
  // levantada, a ponte é uma parede na coluna da dobradiça (invisível: o desenho é a própria ponte)
  wall(e, on) { for (let r = e.r - Math.round(e.len / TS) + 1; r < e.r; r++) if (r >= 0) World.tiles[r * World.w + e.c] = on ? T.RUNE : T.AIR; },
  face(e) { return { x: e.hx + 3 * TS, y: e.hy - 8 * TS }; },
  lower(e) {
    if (!e || e.state !== 'up') return;
    e.state = 'fall'; e.av = 0; this.wall(e, false); SFX.lever(); SFX.rumble(); Game.shake(2);
  },
  update(e, dt) {
    e.talk = Math.max(0, e.talk - dt); e.shake = Math.max(0, e.shake - dt * 1.4);
    if (e.state !== 'fall') return;
    e.av += 2.2 * dt; e.ang = Math.max(0, e.ang - e.av * dt * 2.2);
    if (e.ang > 0) return;
    e.state = 'down'; e.plat = true; SFX.slam(); SFX.impact(); Game.shake(7); Game.hitstop(4);
    for (let i = 0; i < 26; i++) FX.add(e.x + Math.random() * e.len, e.hy - 2, { vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 120, life: 0.9, size: 1.6, c: 'w', g: 300 });
    FX.burst(e.x + 20, e.hy, 30, 'c', 220, { life: 0.8, g: 0 });
  },
  draw(ctx, e, x, y) {
    const hx = x + e.len, hy = y, t = e.t, sh = e.shake > 0 ? Math.sin(t * 60) * 2 * e.shake : 0;
    // o ROSTO DO PORTÃO, esculpido na guarita: a boca selada por uma barra; quando responde, a barra some e a boca acende
    const f = { x: hx + 3 * TS + sh, y: hy - 8 * TS }, talk = Math.min(1, e.talk), open = e.state !== 'up' ? 1 : talk;
    R.draw(R.glow(open > 0.1 ? 'c' : 'm', 64), f.x, f.y, 1.3, 0.15 + 0.3 * open, true);
    ctx.beginPath(); ctx.moveTo(f.x - 46, f.y - 40); ctx.quadraticCurveTo(f.x, f.y - 70, f.x + 46, f.y - 40); ctx.lineTo(f.x + 40, f.y + 30); ctx.quadraticCurveTo(f.x, f.y + 58, f.x - 40, f.y + 30); ctx.closePath();
    ctx.fillStyle = 'rgba(20,16,26,0.96)'; ctx.fill(); ctx.strokeStyle = VIOLET(0.45); ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(f.x - 30, f.y - 22); ctx.quadraticCurveTo(f.x - 18, f.y - 30, f.x - 6, f.y - 22); ctx.moveTo(f.x + 6, f.y - 22); ctx.quadraticCurveTo(f.x + 18, f.y - 30, f.x + 30, f.y - 22); ctx.strokeStyle = wa(0.22); ctx.stroke();
    for (const s of [-1, 1]) {
      const ex = f.x + s * 18, ey = f.y - 12;
      if (open > 0.1) { R.draw(R.glow('c', 16), ex, ey, 1, 0.8 * open, true); ctx.beginPath(); ctx.ellipse(ex, ey, 6, 3 * open + 0.5, 0, 0, Math.PI * 2); ctx.fillStyle = '#a5f3fc'; ctx.fill(); }
      else { ctx.beginPath(); ctx.moveTo(ex - 7, ey); ctx.quadraticCurveTo(ex, ey + 3, ex + 7, ey); ctx.strokeStyle = wa(0.4); ctx.lineWidth = 1.4; ctx.stroke(); }
    }
    ctx.beginPath(); ctx.moveTo(f.x - 4, f.y - 6); ctx.lineTo(f.x - 7, f.y + 8); ctx.lineTo(f.x + 7, f.y + 8); ctx.lineTo(f.x + 4, f.y - 6); ctx.strokeStyle = wa(0.15); ctx.lineWidth = 1; ctx.stroke();
    const mo = open > 0.1 ? 4 + 4 * Math.abs(Math.sin(t * 12)) * talk : 0;
    ctx.beginPath(); ctx.ellipse(f.x, f.y + 24, 18, 2 + mo, 0, 0, Math.PI * 2); ctx.fillStyle = open > 0.1 ? 'rgba(34,211,238,0.5)' : '#050407'; ctx.fill();
    if (open <= 0.1) { rrect(ctx, f.x - 24, f.y + 20, 48, 7, 2); ctx.fillStyle = '#1c1724'; ctx.fill(); ctx.strokeStyle = AMBER(0.5); ctx.lineWidth = 1; ctx.stroke(); for (const s of [-16, 16]) { ctx.beginPath(); ctx.arc(f.x + s, f.y + 23.5, 1.6, 0, Math.PI * 2); ctx.fillStyle = AMBER(0.7); ctx.fill(); } }
    // a ponte: tábuas escuras com cintas de ferro, girando em volta da dobradiça
    const ca2 = Math.cos(e.ang), sa = Math.sin(e.ang), tipX = hx - ca2 * e.len, tipY = hy - sa * e.len, th = e.state === 'up' ? 26 : 16;
    // as correntes: do alto da guarita até a ponta da ponte
    ctx.strokeStyle = 'rgba(205,195,220,0.4)'; ctx.lineWidth = 1.6;
    for (const off of [0, 8]) { ctx.beginPath(); ctx.moveTo(hx + 4, hy - 13 * TS + off); ctx.lineTo(tipX + (e.state === 'up' ? -8 : 4), tipY + off * 0.2); ctx.stroke(); }
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(e.ang);
    rrect(ctx, -e.len, 0, e.len, th, 3); ctx.fillStyle = '#17110f'; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); for (let px = -e.len + 24; px < 0; px += 24) { ctx.moveTo(px, 2); ctx.lineTo(px, th - 2); } ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.stroke();
    for (const bx of [-e.len + 20, -e.len * 0.5, -40]) { ctx.fillStyle = 'rgba(120,110,140,0.35)'; ctx.fillRect(bx, 0, 10, th); }
    ctx.beginPath(); ctx.moveTo(-e.len + 4, 0.5); ctx.lineTo(-4, 0.5); ctx.strokeStyle = e.state === 'down' ? ca(0.65) : ca(0.25); ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.arc(hx - 4, hy - 8, 6, 0, Math.PI * 2); ctx.fillStyle = '#1c1724'; ctx.fill(); ctx.strokeStyle = AMBER(0.5); ctx.stroke();
  },
});

// A FRASE DE PEDRA: uma pedra por palavra, flutuando sobre o poço. Na ordem da frase (IT IS A BRIDGE) elas são só
// fantasmas (não seguram ninguém); o gancho puxa uma pedra e ela troca de lugar com a da esquerda. Na ordem da pergunta
// (IS IT A BRIDGE?) o castelo responde YES, IT IS: as pedras viram chão e nasce o "?" de argola no fim.
Ents.reg('wordrow', {
  layer: 'back',
  init(e) {
    const D = CASTLE[e.opts.row]; e.id = e.opts.row; e.order = D.words.slice(); e.answer = D.answer; e.reply = D.reply;
    e.slot = (e.opts.slot || 3) * TS; e.rise = (e.opts.rise || 0) * TS; e.x = e.c * TS; e.y = e.r * TS; e.w = e.slot * e.order.length; e.h = 24; e.solved = false; e.wrongs = 0; e.glow = 0;
    e.stones = e.order.map(w => Ents.spawn('wordstone', { row: e, word: w, x: 0, y: e.y }));
    for (const s of e.stones) { const i = e.order.indexOf(s.word); s.x = this.slotX(e, i); s.y = this.slotY(e, i); s.px = s.x; s.py = s.y; }
  },
  // cada lugar da frase: 3 colunas para a direita e (na escada) um degrau acima do anterior
  slotX(e, i) { return e.x + i * e.slot + 2; },
  slotY(e, i) { return e.y - i * e.rise; },
  check(e) {
    if (e.solved) return;
    if (e.order.join(' ') === e.answer.join(' ')) return this.solve(e);
    e.wrongs++;
    const tip = (CASTLE[e.id].tips || {})[e.order.join(' ')];
    if (tip && Game.echoBorn) { if (!e.tipsSeen) e.tipsSeen = {}; if (!e.tipsSeen[tip.en]) { e.tipsSeen[tip.en] = true; Echo.talk([tip]); return; } }
    if (e.wrongs >= 2 && !e.tipped && Game.echoBorn) { e.tipped = true; Echo.talk(ECHO.lines.rowWrong); }
  },
  solve(e) {
    e.solved = true; e.glow = 1; Hints.mark(e.id);
    for (const s of e.stones) { s.plat = true; s.glow = 1; }
    Voice.say(Sentence.speakable(e.order.concat('?')), 'door');
    Castle.say(e.x + e.w / 2, e.y - e.rise * 2 - 40, e.reply, { col: 'c' });
    SFX.law(); Game.shake(4); Game.hitstop(3);
    FX.burst(e.x + e.w / 2, e.y + 10, 50, 'c', 300, { life: 0.9, g: 0 }); FX.burst(e.x + e.w / 2, e.y + 10, 24, 'm', 220, { life: 0.7, g: 0 });
    const [c, r] = e.opts.ring; Game.later(0.9, () => { Ents.spawn('ring', { c, r, opts: { q: true } }); SFX.shimmer(); if (Game.echoBorn) Game.later(0.4, () => Echo.talk(ECHO.lines.rowOk)); });
    for (const w of e.order.join(' ').split(' ')) { if (WORDS[w] && !Game.wordsSeen.has(w)) { Game.wordsSeen.add(w); Game.learnedOrder.push(w); } Game.grimoireWord(w, e.answer.join(' ') + '?'); }
    if (e.opts.letter != null) Game.later(1.2, () => { Ents.spawn('letter', { index: e.opts.letter, x: e.x + e.w / 2, y: e.y - 20, magnet: true, seek: true }); SFX.wordAppear(); });
  },
  update(e, dt) { e.glow = Math.max(0, e.glow - dt * 0.5); },
  draw(ctx, e, x, y) {
    // o lugar de cada pedra (o contorno do degrau) e, no fim da frase, o ponto que falta: "." vira "?" quando ela é pergunta
    for (let i = 0; i < e.order.length; i++) { const sx = x + i * e.slot + 2, sy = y - i * e.rise; ctx.fillStyle = e.solved ? ca(0.05) : VIOLET(0.05); ctx.fillRect(sx, sy + 22, e.slot - 4, 3 * TS - 22); }
    if (!e.solved) R.draw(R.text('.', '900 26px Orbitron, Inter, sans-serif', wa(0.35), null, 0), x + e.w + 6, y - (e.order.length - 1) * e.rise + 8, 1, 0.6 + 0.3 * Math.sin(e.t * 2));
  },
});
Ents.reg('wordstone', {
  layer: 'mid',
  init(e) { e.w = e.row.slot - 4; e.h = 22; e.hook = 'stone'; e.plat = false; e.dx = 0; e.dy = 0; e.shake = 0; e.glow = 0; e.hop = 0; e.bob = e.word.length * 1.7; },
  pull(e) {
    const row = e.row; if (row.solved) return;
    const i = row.order.indexOf(e.word);
    if (i <= 0) { e.shake = 0.7; SFX.thud(); return; }
    [row.order[i - 1], row.order[i]] = [row.order[i], row.order[i - 1]];
    e.hop = 1; SFX.stone(); Voice.say(WORDS[e.word] ? WORDS[e.word].say : e.word, 'echo', { cut: true });
    Game.later(0.4, () => Ents.types.wordrow.check(row));
  },
  update(e, dt) {
    const W2 = Ents.types.wordrow, row = e.row, i = row.order.indexOf(e.word), tx = W2.slotX(row, i), ox = e.x, oy = e.y;
    e.x = approach(e.x, tx, 420 * dt); e.hop = Math.max(0, e.hop - dt * 2.4);
    e.baseY = approach(e.baseY == null ? W2.slotY(row, i) : e.baseY, W2.slotY(row, i), 160 * dt);
    e.y = e.baseY + (row.solved ? 0 : Math.sin(e.t * 2 + e.bob) * 3) - Math.sin(e.hop * Math.PI) * 22;
    e.dx = e.x - ox; e.dy = e.y - oy; e.shake = Math.max(0, e.shake - dt * 1.5); e.glow = Math.max(0, e.glow - dt * 0.6);
  },
  draw(ctx, e, x, y) {
    const solid = e.row.solved, sx = e.shake > 0 ? Math.sin(e.t * 60) * 2 * e.shake : 0, isVerb = WORDS[e.word] && WORDS[e.word].cls === 'verb';
    x += sx;
    ctx.save(); ctx.globalAlpha = solid ? 1 : 0.55;
    if (solid) R.draw(R.glow('c', 40), x + e.w / 2, y + 8, e.w / 60, 0.25 + e.glow * 0.5, true);
    rrect(ctx, x, y, e.w, e.h, 5); ctx.fillStyle = solid ? '#15121c' : 'rgba(30,24,44,0.5)'; ctx.fill();
    ctx.strokeStyle = solid ? ca(0.75) : (e.hop > 0 ? 'rgba(240,171,252,0.9)' : wa(0.35)); ctx.lineWidth = 1.2; if (!solid) ctx.setLineDash([4, 3]); ctx.stroke(); ctx.setLineDash([]);
    if (solid) { ctx.beginPath(); ctx.moveTo(x + 4, y + 0.5); ctx.lineTo(x + e.w - 4, y + 0.5); ctx.strokeStyle = ca(0.9); ctx.stroke(); }
    ctx.restore();
    R.draw(R.text(e.word, '900 13px Orbitron, Inter, sans-serif', '#ffffff', isVerb ? 'rgba(217,70,239,0.9)' : 'rgba(34,211,238,0.7)', 6), x + e.w / 2, y + e.h / 2 + 1, 1, solid ? 1 : 0.8);
  },
});

// AS PORTAS DO SALÃO: quatro portas na parede do fundo, cada uma com o seu painel (doors.hall). Fechada ('shut'), ↑
// pergunta. A de verdade abre ('open': ↑ entra); o MÍMICO pula para fora ('gone': fica o batente quebrado).
Ents.reg('castledoor', {
  layer: 'back',
  init(e) {
    e.w = 64; e.h = 104; e.x = e.c * TS - 16; e.y = (e.r + 1) * TS - e.h; e.state = 'shut'; e.openK = 0; e.shake = 0; e.talk = 0;
    const id = e.opts.door;
    World.doors[id] = { id, def: World.level.doors.hall, kind: 'pedestal', x: e.c * TS, y: e.r * TS, w: 32, h: 32, open: false, opening: 0, errors: 0, read: true, hint: false, morph: 0, ent: e };
  },
  update(e, dt) { e.shake = Math.max(0, e.shake - dt * 1.4); e.talk = Math.max(0, e.talk - dt); if (e.state === 'open') e.openK = Math.min(1, e.openK + dt * 1.4); },
  draw(ctx, e, x, y) {
    const t = e.t, w = e.w, h = e.h, sx = e.shake > 0 ? Math.sin(t * 60) * 2 * e.shake : 0, mimic = e.opts.i !== Castle.realDoor;
    x += sx;
    // o batente de pedra (arco gótico)
    ogivePath(ctx, x - 6, y - 14, w + 12, h + 14); ctx.fillStyle = '#0c0a10'; ctx.fill(); ctx.strokeStyle = VIOLET(0.4); ctx.lineWidth = 2; ctx.stroke();
    if (e.state === 'gone') {
      ogivePath(ctx, x + 2, y - 4, w - 4, h + 4); ctx.fillStyle = '#050407'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 4, y + h); ctx.lineTo(x + 10, y + h - 26); ctx.lineTo(x + 6, y + h - 44); ctx.moveTo(x + w - 4, y + h); ctx.lineTo(x + w - 12, y + h - 30); ctx.strokeStyle = 'rgba(90,60,40,0.7)'; ctx.lineWidth = 3; ctx.stroke();
      return;
    }
    if (e.state === 'open') {
      // aberta: o corredor aceso do outro lado e as folhas viradas para dentro
      ogivePath(ctx, x + 2, y - 4, w - 4, h + 4); const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, ca(0.25 * e.openK)); g.addColorStop(1, ca(0.06)); ctx.fillStyle = '#030406'; ctx.fill(); ctx.fillStyle = g; ctx.fill();
      R.draw(R.glow('c', 48), x + w / 2, y + h * 0.6, 1.4, 0.4 * e.openK, true);
      for (const s of [0, 1]) { const k = e.openK; ctx.fillStyle = '#1a120d'; const lw = (w / 2 - 2) * (1 - 0.8 * k); ctx.fillRect(s ? x + w - 2 - lw : x + 2, y + 6, lw, h - 6); }
      return;
    }
    // fechada: duas folhas de madeira escura, cintas de ferro e a aldrava em "?"
    const br = mimic ? 1 + 0.012 * Math.sin(t * 2.6 + e.opts.i) : 1;   // o mímico respira (bem de leve)
    ctx.save(); ctx.translate(x + w / 2, y + h); ctx.scale(1, br); ctx.translate(-(x + w / 2), -(y + h));
    ogivePath(ctx, x + 2, y - 4, w - 4, h + 4); const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#1f1510'); g.addColorStop(1, '#130d0a'); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); for (const px of [x + 14, x + w - 14]) { ctx.moveTo(px, y + 6); ctx.lineTo(px, y + h); } ctx.stroke();
    for (const yy of [y + 22, y + h - 24]) { ctx.fillStyle = 'rgba(120,110,140,0.4)'; ctx.fillRect(x + 4, yy, w - 8, 5); }
    R.draw(R.text('?', '900 15px Orbitron, Inter, sans-serif', AMBER(0.95), 'rgba(251,191,36,0.7)', 6), x + w / 2, y + h * 0.5, 1, 0.9);
    ctx.restore();
    // no clarão do raio, a sombra dos dentes do mímico aparece por um instante (quem presta atenção percebe)
    if (mimic && Castle.flash > 0.25) {
      ctx.save(); ctx.globalAlpha = Castle.flash * 0.85; ctx.beginPath();
      for (let i = 0; i < 6; i++) { const px = x + 8 + i * (w - 16) / 5; ctx.moveTo(px - 4, y + h * 0.62); ctx.lineTo(px, y + h * 0.62 + 9); ctx.lineTo(px + 4, y + h * 0.62); }
      ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
    }
    if (e.talk > 0) R.draw(R.glow(mimic ? 'm' : 'c', 40), x + w / 2, y + h * 0.4, 1.2, 0.5 * Math.min(1, e.talk), true);
  },
});

// MÍMICO: a porta que mentia. Pula atrás da Nexy de boca aberta (os dentes em magenta). O pisão fecha a boca dele por
// um instante (aí ele não machuca); dois pisões ou um giro o quebram. Fogo, laser e o tiro da Echo também valem.
Ents.reg('mimic', {
  layer: 'enemy',
  init(e) { e.w = 44; e.h = 46; e.enemy = true; e.kind = 'enemy'; e.creature = 'MIMIC'; e.state = 'hop'; e.hopT = 0.7; e.res = {}; e.shut = 0; e.hp = 2; e.vx = 0; e.vy = -360; e.dir = e.dir || -1; Game.registerCreature('MIMIC'); },
  stomp(e) {
    e.hp--; if (e.hp <= 0) return Enemy.kill(e, 'pop', P.facing);
    e.shut = 1.4; e.harmless = true; e.vx = 0; SFX.clang(); Game.shake(2);
  },
  update(e, dt) {
    if (e.state === 'dying') return Enemy.dyingUpdate(e, dt);
    if (e.shut > 0) { e.shut -= dt; if (e.shut <= 0) e.harmless = false; Enemy.physics(e, dt); return; }
    Enemy.physics(e, dt);
    if (e.onGround) { e.vx = approach(e.vx, 0, 900 * dt); e.hopT -= dt; }
    if (e.onGround && e.hopT <= 0 && !P.dead) { e.dir = sign(P.cx - (e.x + e.w / 2)) || e.dir; e.vy = -470; e.vx = e.dir * 160; e.hopT = 0.9; SFX.bump(); }
    if (e.res.wall) e.vx = -e.vx * 0.5;
  },
  draw(ctx, e, x, y) {
    const cx = x + e.w / 2, t = e.t, open = e.shut > 0 ? 0 : 0.5 + 0.5 * Math.abs(Math.sin(t * 7));
    Enemy.rim(cx, y + e.h / 2, e.w);
    ctx.save(); ctx.translate(cx, y + e.h); if (e.state === 'dying') ctx.rotate(e.spinA || 0); ctx.scale(e.dir, 1);
    // o corpo: um pedaço de porta (madeira e ferro) que virou boca
    rrect(ctx, -22, -46, 44, 46, [12, 12, 4, 4]); ctx.fillStyle = '#1d130e'; ctx.fill(); ctx.strokeStyle = 'rgba(240,171,252,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = 'rgba(120,110,140,0.45)'; ctx.fillRect(-22, -34, 44, 4);
    const my = -16, mh = 3 + open * 11;
    ctx.beginPath(); ctx.ellipse(6, my, 15, mh, 0, 0, Math.PI * 2); ctx.fillStyle = '#05030a'; ctx.fill();
    if (open > 0.05) {
      ctx.beginPath(); for (let i = 0; i < 5; i++) { const px = -6 + i * 6; ctx.moveTo(px - 2.5, my - mh); ctx.lineTo(px, my - mh + 5); ctx.lineTo(px + 2.5, my - mh); ctx.moveTo(px - 2.5, my + mh); ctx.lineTo(px, my + mh - 5); ctx.lineTo(px + 2.5, my + mh); } ctx.fillStyle = '#f5d0fe'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(8, my + mh * 0.4, 6, 3, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(217,70,239,0.85)'; ctx.fill();
    }
    R.draw(R.glow('m', 10), 10, -34, 1, 0.7, true);
    ctx.beginPath(); ctx.arc(10, -36, 2.2, 0, Math.PI * 2); ctx.fillStyle = e.shut > 0 ? wa(0.4) : '#f0abfc'; ctx.fill();
    ctx.restore();
  },
});

/* ---------- a chegada no castelo (1ª visita): o narrador, a tabela das perguntas (o verbo pula para a frente) e o gancho ---------- */
const CastleIntro = {
  active: false, t: 0, zoom: 1, sat: 0, letter: 0, timeScale: 0, i: -1, pt: 0, text: null, textT: 0, voiceDone: true, tableK: 0, hi: -1, phase: 'lines',
  start() {
    Object.assign(this, { active: true, t: 0, i: -1, pt: 0, text: null, textT: 0, voiceDone: true, tableK: 0, letter: 0, zoom: 1, sat: 0, phase: 'lines', hi: -1 });
    Game.state = 'cinematic'; Game.clearInput(); P.vx = 0;
    Music.set({ bass: 0, organ: 0, perc: 0, pad: 0.6 }); SFX.riser(1.4); SFX.thunder();
    this.next();
  },
  say(line, who = 'story') {
    this.text = line; this.textT = 0; this.voiceDone = false; this.pt = 0;
    if (!Voice.say(line.en, who, { cut: true, onEnd: () => { this.voiceDone = true; } })) this.voiceDone = true;
  },
  next() {
    this.i++;
    if (this.phase === 'lines' && this.i < CASTLE.intro.length) return this.say(CASTLE.intro[this.i]);
    const order = ['lines', 'table', 'contrast', 'law', 'hook'], at = order.indexOf(this.phase);
    if (at >= order.length - 1) return this.end();
    this.phase = order[at + 1]; this.hi = -1;
    if (this.phase === 'table') { this.say(CASTLE.tableLine); SFX.letter(); }
    else if (this.phase === 'contrast') this.say(CASTLE.contrast, 'echo');
    else if (this.phase === 'law') { this.say({ en: CASTLE.law.en.charAt(0) + CASTLE.law.en.slice(1).toLowerCase() + '.', pt: CASTLE.law.pt }, 'door'); SFX.impact(); SFX.warDrum(); Game.shake(4); }
    else if (this.phase === 'hook') { this.say(CASTLE.hookLine, 'echo'); SFX.shimmer(); }
  },
  ready(min, max = min + 6) { return this.pt >= min && (this.voiceDone || this.pt >= max); },
  key(e) {
    if (e.code === 'Escape') { Voice.stop(); return this.end(); }
    if (['Enter', 'NumpadEnter', 'Space', 'KeyZ'].includes(e.code) && this.pt > 0.5) this.tap();
  },
  tap() { if (this.pt < 0.5) return; Voice.stop(); this.voiceDone = true; this.next(); },
  update(dt) {
    if (!this.active) return;
    this.t += dt; this.pt += dt; this.textT += dt;
    this.letter = Math.min(1, this.letter + dt * 2);
    if (this.phase !== 'lines') this.tableK = Math.min(1, this.tableK + dt * 1.6);
    if (this.phase === 'table') { const n = Math.floor((this.pt - 0.3) / 1.3); if (n !== this.hi && n >= 0 && n < CASTLE.table.length) { this.hi = n; SFX.select(); } }
    const wait = { lines: this.i === 0 ? 2.6 : 3, table: 4.6, contrast: 4, law: 3.4, hook: 3.2 }[this.phase];
    if (this.ready(wait, this.phase === 'table' ? 12 : wait + 6)) this.next();
  },
  end() {
    if (!this.active) return;
    this.active = false; this.letter = 0;
    Save.data.met.castle = true; Save.data.met.hook = true; Save.write();
    Music.normal();
    if (Game.state === 'cinematic') Game.state = 'play';
    Game.clearInput();
    Game.later(0.6, () => Echo.talk(ECHO.lines.hook.concat(ECHO.lines.castle)));
  },
  drawWorld() { },
  // uma linha da tabela: as palavras em cápsulas; na vez dela, o verbo sobe em arco e pousa na frente, e nasce o "?"
  row(ctx, row, cx, cy, k) {
    const font = '900 20px Orbitron, Inter, sans-serif', gap = 16, ws = row.s.map(w => R.text(w, font, '#ffffff', null, 0).w + 26);
    const total = ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1), order = row.s.map((_, i) => i), q = [row.v].concat(order.filter(i => i !== row.v));
    const pos = (ord, i) => { let x = cx - total / 2; for (const j of ord) { if (j === i) return x + ws[j] / 2; x += ws[j] + gap; } return x; };
    row.s.forEach((w, i) => {
      const x0 = pos(order, i), x1 = pos(q, i), x = lerp(x0, x1, k), lift = i === row.v ? -Math.sin(k * Math.PI) * 46 : 0, verb = i === row.v;
      capsulePath(ctx, x, cy + lift, ws[i], 30); ctx.fillStyle = verb ? 'rgba(217,70,239,0.22)' : 'rgba(10,15,18,0.9)'; ctx.fill();
      ctx.strokeStyle = verb ? '#d946ef' : ca(0.6); ctx.lineWidth = 1.2; ctx.stroke();
      R.draw(R.text(w, font, '#ffffff', verb ? 'rgba(217,70,239,0.9)' : null, verb ? 8 : 0), x, cy + lift + 1, 1, 1);
    });
    R.draw(R.text(k > 0.6 ? '?' : '.', '900 26px Orbitron, Inter, sans-serif', '#ffffff', k > 0.6 ? 'rgba(217,70,239,1)' : null, 10), cx + total / 2 + 20, cy + 2, 1 + (k > 0.6 ? 0.2 * (1 - (k - 0.6) / 0.4) : 0), 1);
  },
  drawScreen(ctx) {
    if (!this.active) return;
    const W = CFG.VIEW_W, H = CFG.VIEW_H, bar = 62 * this.letter;
    // depois das falas, o mundo escurece atrás da tabela, da lei e do gancho
    if (this.phase !== 'lines') { ctx.fillStyle = `rgba(2,1,5,${(0.62 * this.tableK).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
    if (this.text) {
      const k = Math.min(1, this.textT * 3);
      R.draw(R.text(this.text.en, '700 22px Orbitron, Inter, sans-serif', '#ffffff', this.phase === 'law' ? 'rgba(217,70,239,0.95)' : 'rgba(167,139,250,0.95)', 12), W / 2, 96, 1, k);
      if (this.text.pt) R.draw(R.text(this.text.pt, '400 14px Inter, sans-serif', wa(0.78), null, 0), W / 2, 124, 1, k);
    }
    if (this.phase === 'table' || this.phase === 'contrast') {
      const k = this.tableK, x0 = W / 2 - 340, y0 = 160;
      ctx.save(); ctx.globalAlpha = k; rrect(ctx, x0, y0, 680, 250, 16); ctx.fillStyle = 'rgba(4,3,8,0.94)'; ctx.fill(); ctx.strokeStyle = VIOLET(0.5); ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
      CASTLE.table.forEach((row, i) => {
        const cy = y0 + 58 + i * 72, done = this.phase === 'contrast' || i < this.hi, kk = done ? 1 : i === this.hi ? clamp((this.pt - 0.3 - i * 1.3) / 0.8, 0, 1) : 0;
        ctx.save(); ctx.globalAlpha = clamp(k * 3 - i * 0.5, 0, 1); this.row(ctx, row, W / 2 - 20, cy, kk); ctx.restore();
        R.draw(R.text(row.pt, '400 11px Inter, sans-serif', wa(0.6), null, 0), W / 2 - 20, cy + 28, 1, clamp(k * 3 - i * 0.5, 0, 1) * (kk > 0.6 ? 1 : 0.5));
      });
    }
    if (this.phase === 'law') {
      const k = Math.min(1, this.pt * 1.5), y0 = 200;
      ctx.save(); ctx.globalAlpha = k; rrect(ctx, W / 2 - 300, y0, 600, 150, 18); ctx.fillStyle = 'rgba(6,3,10,0.96)'; ctx.fill(); ctx.strokeStyle = 'rgba(217,70,239,0.7)'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
      R.draw(R.text('THE FOURTH LAW OF WORDS', '700 12px Orbitron, Inter, sans-serif', ca(0.85), null, 0), W / 2, y0 + 30, 1, k);
      ['WORDS ARE MAGIC', 'WORDS ARE THE FLOOR', 'WHAT YOU SAY IS TRUE'].forEach((l, i) => R.draw(R.text(l, '600 9px Orbitron, Inter, sans-serif', wa(0.4), null, 0), W / 2 - 180 + i * 180, y0 + 54, 1, k));
      R.draw(R.text(CASTLE.law.en, '900 24px Orbitron, Inter, sans-serif', '#ffffff', 'rgba(217,70,239,1)', 16), W / 2, y0 + 92, 1 + 0.15 * Math.max(0, 1 - this.pt * 2), k);
      R.draw(R.text(CASTLE.law.pt, '400 13px Inter, sans-serif', wa(0.7), null, 0), W / 2, y0 + 122, 1, k);
    }
    if (this.phase === 'hook') {
      const k = Math.min(1, this.pt * 1.2), cx = W / 2, cy = 290;
      R.draw(R.glow('m', 90), cx, cy, 1.4, 0.5 * k, true);
      R.draw(R.text('?', '900 90px Orbitron, Inter, sans-serif', '#ffffff', 'rgba(217,70,239,1)', 26), cx, cy, 0.6 + 0.4 * P.easeBack(Math.min(1, this.pt * 1.5)), k);
      R.draw(R.text(document.body.classList.contains('touch') ? 'HOOK' : Input.padSeen ? 'RB · HOOK' : 'E · HOOK', '700 13px Orbitron, Inter, sans-serif', '#ffffff', 'rgba(217,70,239,0.8)', 8), cx, cy + 74, 1, k);
    }
    R.draw(R.text(Input.padSeen ? 'A · NEXT' : 'ENTER · NEXT  ·  ESC · SKIP', '500 9px Orbitron, Inter, sans-serif', wa(0.45), null, 0), W - 90, H - bar - 14);
  },
};

/* ============================== O FUNDO DO CASTELO ==============================
   Fora (a ponte, o pátio): o céu da tempestade com a lua atrás das nuvens, as montanhas e a cidade lá embaixo, quase
   apagada; o castelo enorme atrás, com torres, janelas violeta e as ANTENAS que espalham o silêncio (anéis ciano).
   Dentro (o salão, o corredor): a parede do fundo com arcos em duas profundidades e a luz dos raios entrando.
   As camadas grandes são pintadas uma vez (makeCastleFar / makeCastleKeep / makeCastleHall). */
BG.makeCastleFar = function () {
  const s = R.make(1920, 540), x = s.x, rnd = mulberry32(77);
  const g = x.createLinearGradient(0, 0, 0, 540); g.addColorStop(0, '#05030b'); g.addColorStop(0.55, '#0e0a1c'); g.addColorStop(1, '#130f22');
  x.fillStyle = g; x.fillRect(0, 0, 1920, 540);
  for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(220,225,255,${(0.1 + rnd() * 0.35).toFixed(2)})`; x.fillRect(rnd() * 1920, rnd() * 300, 1.2, 1.2); }
  // a lua, atrás das nuvens
  const mg = x.createRadialGradient(1380, 110, 0, 1380, 110, 140); mg.addColorStop(0, 'rgba(220,230,255,0.3)'); mg.addColorStop(1, 'rgba(220,230,255,0)'); x.fillStyle = mg; x.fillRect(1240, 0, 280, 260);
  x.beginPath(); x.arc(1380, 110, 34, 0, Math.PI * 2); x.fillStyle = 'rgba(230,236,255,0.85)'; x.fill();
  // nuvens de tempestade
  for (let i = 0; i < 26; i++) { const cx = rnd() * 1920, cy = 40 + rnd() * 200, r = 60 + rnd() * 120; const cg = x.createRadialGradient(cx, cy, 0, cx, cy, r); cg.addColorStop(0, 'rgba(20,16,36,0.75)'); cg.addColorStop(1, 'rgba(20,16,36,0)'); x.fillStyle = cg; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
  // montanhas
  for (const [base, col, amp] of [[380, '#0b0916', 90], [430, '#08070f', 60]]) {
    x.beginPath(); x.moveTo(0, 540); for (let px = 0; px <= 1920; px += 24) x.lineTo(px, base - Math.abs(Math.sin(px * 0.004 + base) * amp) - rnd() * 14); x.lineTo(1920, 540); x.closePath(); x.fillStyle = col; x.fill();
  }
  // a cidade lá embaixo, quase apagada (a luz volta no fim do Mundo 1)
  for (let i = 0; i < 90; i++) { const px = rnd() * 1920, ph = 8 + rnd() * 40; x.fillStyle = '#06050c'; x.fillRect(px, 470 - ph, 10 + rnd() * 16, ph + 80); if (rnd() < 0.5) { x.fillStyle = rnd() < 0.5 ? 'rgba(34,211,238,0.25)' : 'rgba(217,70,239,0.2)'; x.fillRect(px + 3, 474 - ph, 2, 2); } }
  return s;
};
BG.makeCastleKeep = function () {
  const s = R.make(1600, 600), x = s.x, rnd = mulberry32(31);
  const tower = (cx, top, w) => {
    x.beginPath(); x.moveTo(cx - w / 2, 600); x.lineTo(cx - w / 2, top); x.lineTo(cx, top - w * 1.6); x.lineTo(cx + w / 2, top); x.lineTo(cx + w / 2, 600); x.closePath();
    x.fillStyle = '#0a0812'; x.fill(); x.strokeStyle = 'rgba(167,139,250,0.22)'; x.lineWidth = 1.2; x.stroke();
    for (let wy = top + 30; wy < 560; wy += 46 + rnd() * 20) if (rnd() < 0.6) { x.fillStyle = rnd() < 0.7 ? 'rgba(167,139,250,0.4)' : 'rgba(251,191,36,0.35)'; ogivePath(x, cx - 4, wy, 8, 16); x.fill(); }
    // a antena no pico
    x.beginPath(); x.moveTo(cx, top - w * 1.6); x.lineTo(cx, top - w * 1.6 - 50); x.strokeStyle = 'rgba(200,210,230,0.4)'; x.lineWidth = 1.4; x.stroke();
    for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(cx - 10 + k * 3, top - w * 1.6 - 16 - k * 12); x.lineTo(cx + 10 - k * 3, top - w * 1.6 - 16 - k * 12); x.stroke(); }
  };
  x.fillStyle = '#08060e'; x.fillRect(200, 330, 1200, 270);
  for (let px = 200; px < 1400; px += 40) { x.fillStyle = '#08060e'; x.fillRect(px, 318, 22, 14); }
  [[300, 200, 70], [520, 120, 90], [800, 40, 120], [1080, 130, 90], [1300, 210, 70], [660, 230, 50], [950, 220, 50]].forEach(([cx, top, w]) => tower(cx, top, w));
  s.antennas = [[300, 200 - 112 - 50], [520, 120 - 144 - 50], [800, 40 - 192 - 50], [1080, 130 - 144 - 50], [1300, 210 - 112 - 50]];
  return s;
};
BG.makeCastleHall = function () {
  const s = R.make(1024, 540), x = s.x;
  x.fillStyle = '#07060b'; x.fillRect(0, 0, 1024, 540);
  // a parede do fundo: arcos altos em fila, colunas com capitel
  for (let i = 0; i < 4; i++) {
    const ax = i * 256 + 40;
    ogivePath(x, ax, 80, 176, 420); x.fillStyle = '#0b0912'; x.fill(); x.strokeStyle = 'rgba(167,139,250,0.14)'; x.lineWidth = 2; x.stroke();
    ogivePath(x, ax + 18, 110, 140, 390); x.strokeStyle = 'rgba(34,211,238,0.05)'; x.lineWidth = 1; x.stroke();
    x.fillStyle = '#0d0b14'; x.fillRect(ax - 22, 60, 22, 480); x.fillStyle = 'rgba(167,139,250,0.08)'; x.fillRect(ax - 22, 60, 2, 480);
    x.fillStyle = '#100d18'; x.fillRect(ax - 28, 60, 34, 14);
  }
  return s;
};
// os trechos da tela que estão dentro do castelo (level.inside) e os de fora (o resto)
Castle.spans = function (camX) {
  const ins = [];
  for (const [a, b] of World.level.inside || []) { const x0 = Math.max(0, a * TS - camX), x1 = Math.min(CFG.VIEW_W, (b + 1) * TS - camX); if (x1 > x0) ins.push([x0, x1]); }
  const out = []; let x = 0;
  for (const [a, b] of ins.sort((p, q) => p[0] - q[0])) { if (a > x) out.push([x, a]); x = Math.max(x, b); }
  if (x < CFG.VIEW_W) out.push([x, CFG.VIEW_W]);
  return { ins, out };
};
BG.drawCastle = function (ctx, camX, camY, time) {
  if (!this.castleFar) { this.castleFar = this.makeCastleFar(); this.castleKeep = this.makeCastleKeep(); this.castleHall = this.makeCastleHall(); }
  const fl = Castle.flash, sp = Castle.spans(camX);
  // FORA: o céu, as montanhas, a cidade, o castelo com as antenas
  if (sp.out.length) {
    ctx.save(); ctx.beginPath(); for (const [a, b] of sp.out) ctx.rect(a - (a > 0 ? 40 : 0), 0, b - a + (a > 0 ? 40 : 0), CFG.VIEW_H); ctx.clip();
    const fx = -((camX * 0.08) % 1920), fy = -(camY * 0.04);
    ctx.drawImage(this.castleFar.c, fx, fy, 1920, 540); ctx.drawImage(this.castleFar.c, fx + 1920, fy, 1920, 540);
    if (Castle.bolt && fl > 0.2) {
      const b = Castle.bolt, rnd = mulberry32(b.seed); let bx = b.x, by = 0;
      ctx.beginPath(); ctx.moveTo(bx, by); while (by < 330) { bx += (rnd() - 0.5) * 60; by += 20 + rnd() * 30; ctx.lineTo(bx, by); }
      ctx.strokeStyle = `rgba(230,240,255,${fl.toFixed(3)})`; ctx.lineWidth = 2; ctx.stroke(); ctx.strokeStyle = `rgba(196,181,253,${(fl * 0.4).toFixed(3)})`; ctx.lineWidth = 7; ctx.stroke();
    }
    const K = this.castleKeep, kx = 900 - camX * 0.3, ky = 20 - camY * 0.15;
    ctx.drawImage(K.c, kx, ky, 1600, 600);
    // as antenas espalham o silêncio: anéis ciano que crescem e somem
    for (const [ax, ay] of K.antennas) {
      const sx = kx + ax, sy = ky + ay; if (sx < -200 || sx > CFG.VIEW_W + 200) continue;
      R.draw(R.glow('c', 10), sx, sy, 1, 0.6 + 0.4 * Math.sin(time * 4 + ax), true);
      for (let k = 0; k < 3; k++) { const ph = (time * 0.5 + k / 3 + ax * 0.001) % 1; ctx.beginPath(); ctx.arc(sx, sy, 8 + ph * 120, 0, Math.PI * 2); ctx.strokeStyle = `rgba(34,211,238,${(0.22 * (1 - ph)).toFixed(3)})`; ctx.lineWidth = 1; ctx.stroke(); }
    }
    ctx.restore();
  }
  // DENTRO: a parede do fundo do salão (as paredes cobrem as emendas)
  if (sp.ins.length) {
    ctx.save(); ctx.beginPath(); for (const [a, b] of sp.ins) ctx.rect(a, 0, b - a, CFG.VIEW_H); ctx.clip();
    const hx = -(((camX - 76 * TS) * 0.45) % 1024), hy = -40 - (camY - 10 * TS) * 0.2;
    for (let k = -1; k < 3; k++) ctx.drawImage(this.castleHall.c, hx + k * 1024, hy, 1024, 540);
    this.drawLibrary(ctx, camX, camY, time);   // a biblioteca: as estantes cobrem os arcos
    if (fl > 0) { ctx.fillStyle = `rgba(196,181,253,${(fl * 0.08).toFixed(3)})`; ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H); }
    ctx.restore();
  }
};
// a chuva da tempestade por cima de tudo (só fora); entorta para trás quando vem a rajada. O clarão do raio cobre a tela.
Castle.drawFront = function (ctx, camX, camY) {
  if (!this.active()) return;
  const t = Game.time, wind = this.gustK, sp = this.spans(camX);
  this.drawNoise(ctx, camX, camY);   // os anéis de som da biblioteca
  King.drawWaves(ctx, camX, camY);   // as ondas do chão do trono
  if (sp.out.length) {
    ctx.save(); ctx.beginPath(); for (const [a, b] of sp.out) ctx.rect(a, 0, b - a, CFG.VIEW_H); ctx.clip();
    ctx.strokeStyle = 'rgba(190,200,230,0.22)'; ctx.lineWidth = 1; ctx.beginPath();
    const slant = -4 - wind * 16;
    for (let i = 0; i < 90; i++) {
      const px = ((i * 97.3 - camX * 0.9 + t * (60 + wind * 300)) % 1000 + 1000) % 1000 - 20, py = ((i * 61.7 + t * 700 - camY * 0.9) % 600 + 600) % 600 - 30;
      ctx.moveTo(px, py); ctx.lineTo(px + slant, py + 18);
    }
    ctx.stroke(); ctx.restore();
  }
  if (this.flash > 0.02) { ctx.fillStyle = `rgba(230,235,255,${(this.flash * (sp.out.length ? 0.22 : 0.08)).toFixed(3)})`; ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H); }
};
