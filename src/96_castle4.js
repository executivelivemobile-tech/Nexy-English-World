/* ============================== O CASTELO, PARTE 4: O FIM DO MUNDO 1 ==============================
   O Rei ajoelhado não tem palavras. A Echo dá à Nexy a primeira palavra do jogo (HELLO, a que a fez nascer) e o atril
   do trono pede "_ !". HELLO! → a cena (KingScene): a palavra voa até ele, a máscara cai, as cápsulas da coroa se
   quebram e as palavras roubadas (as que o jogador aprendeu) voltam para a cidade. Ele diz "Hello... world." e depois
   fala com a voz das portas: era a voz dele. Depois, no painel do Baú (KingPanel): a história dele (WAS/COULD), as
   perguntas de compreensão (errar não pune), a revisão do que foi mais difícil para o jogador no Mundo 1 (o caderno,
   Notebook) e a escalada que fortalece a CHAMA DA FÊNIX (Flame: renascer onde caiu, uma vez por fase, do Mundo 2 em
   diante e nas fases já concluídas). Fechar o painel pela 1ª vez abre a saída atrás do trono. Concluir o castelo
   mostra a tela do Mundo 1 (WorldClear) com as palavras do jogador e o caderno. */

/* ---------- o Rei ajoelhado: a primeira palavra ---------- */
King.liveFinal = function (def) {
  const F = FINALE.give;
  def.inscription = F.lie; def.mold = F.mold.slice();
  def.accept = [{ words: [F.answer], result: { type: 'ask', target: 'king', round: 3 } }];
  def.enact = [{ words: ['*'], result: { type: 'silent', target: 'king', tip: F.tips['*'] } }];
};
// a Echo dá o HELLO (se a barra estiver cheia, a palavra mais antiga sai para dar lugar)
King.giveHello = function () {
  if (Game.bar.includes('HELLO') || Ents.list.some(o => o.type === 'capsule' && o.word === 'HELLO' && !o.dead) || P.dead || Echo.hidden) return;
  if (Game.state === 'panel' && Panel.door && Panel.door.id === 'throne') return;
  if (Game.bar.length >= Game.barMax()) { Game.bar.shift(); UI.renderBar(); }
  Ents.spawn('capsule', { word: 'HELLO', x: Echo.x, y: Echo.y, baseY: Echo.y, homing: true });
  FX.burst(Echo.x, Echo.y, 24, 'm', 200, { life: 0.7, g: 0 });
};
// o rosto debaixo da máscara: um velho de luz (olhos fechados que se abrem, um sorriso)
King.drawFace = function (ctx, e, k, t) {
  ctx.save(); ctx.globalAlpha *= k;
  R.draw(R.glow('c', 30), 0, -42, 1.2, 0.5, true);
  ctx.beginPath(); ctx.ellipse(0, -42, 12, 16, 0, 0, Math.PI * 2);
  const g = ctx.createLinearGradient(0, -58, 0, -26); g.addColorStop(0, '#f5f3ff'); g.addColorStop(1, '#c4b5fd'); ctx.fillStyle = g; ctx.fill();
  // a barba e o cabelo brancos
  ctx.beginPath(); ctx.moveTo(-11, -36); ctx.quadraticCurveTo(0, -12, 11, -36); ctx.quadraticCurveTo(0, -28, -11, -36); ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -55, 12, 5, 0, Math.PI, 0); ctx.fill();
  const open = e.state === 'free' ? 1 : clamp((e.unmask - 0.6) / 0.4, 0, 1);
  for (const sd of [-4.5, 4.5]) {
    ctx.beginPath();
    if (open > 0.2) { ctx.ellipse(sd, -45, 2.2, 1.6 * open, 0, 0, Math.PI * 2); ctx.fillStyle = '#0e7490'; ctx.fill(); }
    else { ctx.moveTo(sd - 2.6, -45); ctx.quadraticCurveTo(sd, -43.5, sd + 2.6, -45); ctx.strokeStyle = '#5b4b8a'; ctx.lineWidth = 1; ctx.stroke(); }
  }
  // a boca (que ele não tinha): fala quando a voz toca
  const talk = KingScene.active && KingScene.who === 'door' && Voice.speaking ? 0.5 + 0.5 * Math.sin(t * 22) : 0;
  ctx.beginPath(); ctx.ellipse(0, -36, 3.4, 0.8 + talk * 2, 0, 0, Math.PI * 2); ctx.fillStyle = '#4c1d95'; ctx.fill();
  ctx.restore();
};

/* ---------- a cena do fim do Mundo 1 ---------- */
const KingScene = {
  active: false, t: 0, zoom: 1, sat: 0, letter: 0, timeScale: 1, flash: 0, ev: {},
  start(e) {
    const mine = Object.keys(Save.data.grimoire.words).filter(w => WORDS[w] && w !== 'HELLO');
    for (let i = mine.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [mine[i], mine[j]] = [mine[j], mine[i]]; }
    Object.assign(this, { active: true, t: 0, zoom: 1, sat: 0, letter: 0, flash: 0, ev: {}, e, text: null, textT: 0, who: null, voiceDone: true, holdT: 0,
      title: 0, shards: [], words: [], pool: mine.slice(0, 26), hello: 0, qi: 0, waitT: 0, caps0: e.caps | 0 });
    e.state = 'kneel'; e.unmask = 0; King.waves = []; EnemyFire.list = []; Power.bolts = [];
    Game.state = 'cinematic'; Game.clearInput(); P.vx = 0; Hook.reset();
    Music.set({ bass: 0, organ: 0, perc: 0, pad: 0.5 }); Music.setDrone(true);
    // ele vem até a Nexy (a câmera fica com os dois)
    this.side = e.cx >= P.cx ? 1 : -1;
    this.q = [
      { at: 5.4, line: FINALE.scene[0], who: 'door' },
      { title: true, gap: 0.3 },
      { line: FINALE.scene[1], who: 'door', gap: 1.4 },
      { line: ECHO.lines.kingVoice[0], who: 'echo', gap: 0.4 },
      { line: FINALE.scene[2], who: 'door', gap: 0.5 },
      { end: true, gap: 1.6 },
    ];
    SFX.impact(); Game.shake(4);
  },
  once(k, fn) { if (!this.ev[k]) { this.ev[k] = true; fn(); } },
  say(line, who) {
    this.text = line; this.textT = 0; this.who = who; this.voiceDone = false;
    this.holdT = Math.max(1.6, line.en.length * 0.06);   // sem voz (ou voz rápida), o texto fica o tempo de ler
    if (!Voice.say(line.en, who, { cut: true, onEnd: () => { this.voiceDone = true; } })) this.voiceDone = true;
  },
  key(e) {
    if (e.code === 'Escape') return this.end();
    if (['Enter', 'NumpadEnter', 'Space', 'KeyZ'].includes(e.code) && this.t > 1) {
      Voice.stop(); this.voiceDone = true; this.holdT = 0;
      if (this.t < 5) this.t = 5;   // pula a subida da palavra e as cápsulas
    }
  },
  tap() { this.key({ code: 'Enter' }); },
  update(dt) {
    if (!this.active) return;
    this.t += dt; this.textT += dt; this.holdT -= dt;
    const t = this.t, e = this.e, fy = King.floorY();
    this.letter = Math.min(1, t * 2);
    this.zoom = 1 + 0.18 * Math.min(1, t / 0.8) * (this.qi >= this.q.length - 1 ? Math.max(0, 1 - this.waitT) : 1);
    this.sat = t < 1.8 ? Math.min(0.7, t * 0.9) : Math.max(0, 0.7 - (t - 1.8) * 0.6);
    // o Rei chega perto da Nexy (ajoelhado) e a câmera enquadra os dois
    const gx = clamp(P.cx + this.side * 4 * TS, (THRONE.c0 + 2) * TS, (THRONE.c1 - 2) * TS);
    e.cx = lerp(e.cx, gx, 1 - Math.exp(-dt * 2.2)); e.cy = lerp(e.cy, fy - 40, 1 - Math.exp(-dt * 3)); Ents.types.king.box(e);
    const camT = clamp((P.cx + e.cx) / 2 - CFG.VIEW_W / 2, 0, World.w * TS - CFG.VIEW_W);
    Cam.x = lerp(Cam.x, camT, 1 - Math.exp(-dt * 3)); Cam.px = Cam.x;
    // os tambores
    for (const [k, at] of [['d1', 0.3], ['d2', 0.9], ['d3', 1.45]]) if (t > at) this.once(k, () => { SFX.warDrum(); Game.shake(3); });
    if (t > 0.5) this.once('beat', () => SFX.heartbeat());
    // HELLO voa da Nexy até o rosto dele (devagar, pesado)
    this.hello = clamp((t - 0.5) / 1.3, 0, 1);
    if (t > 1.8) this.once('hit', () => {
      SFX.impact(); SFX.shatter(); Game.shake(12); this.flash = 1;
      const fx = e.cx, fyy = e.cy - 42;
      for (let i = 0; i < 22; i++) this.shards.push({ x: fx, y: fyy, vx: (Math.random() - 0.5) * 420, vy: -300 + Math.random() * 260, r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, s: 3 + Math.random() * 6 });
      FX.burst(fx, fyy, 70, 'm', 420, { life: 1.2, g: 200 }); FX.burst(fx, fyy, 40, 'c', 300, { life: 1, g: 0 });
    });
    if (t > 1.8) e.unmask = Math.min(1, (e.unmask || 0) + dt / 1.4);
    // as cápsulas da coroa se quebram, uma por uma: cada uma solta uma palavra
    for (let i = 0; i < this.caps0; i++) if (t > 2.7 + i * 0.4) this.once('cap' + i, () => {
      e.caps = Math.max(0, (e.caps | 0) - 1); SFX.glass(); Game.shake(3);
      FX.burst(e.cx, e.cy - 64, 18, i % 2 ? 'c' : 'm', 240, { life: 0.7, g: 100 });
      this.release(this.pool.shift() || 'HELLO', e.cx, e.cy - 64);
    });
    // e as palavras roubadas voltam para a cidade (as que o jogador aprendeu)
    if (t > 4.4) {
      this.once('stream', () => { SFX.choir(2); SFX.riser(1); for (let i = 0; i < 8; i++) Ents.spawn('orb', { x: e.cx, y: e.cy - 40, vx: (i - 3.5) * 70, vy: -360, homing: true, delay: 0.6 + i * 0.05 }); });
      this.streamT = (this.streamT || 0) - dt;
      if (this.streamT <= 0 && this.pool.length) { this.streamT = 0.09; this.release(this.pool.shift(), e.cx + (Math.random() - 0.5) * 30, e.cy - 50); }
    }
    for (const s of this.shards) { s.vy += 700 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.vr * dt; }
    for (const w of this.words) { w.t += dt; w.vy -= 60 * dt; w.x += w.vx * dt; w.y += w.vy * dt; }
    this.words = this.words.filter(w => w.t < 4);
    // as falas, uma depois da outra (cada uma espera a voz da anterior)
    const s = this.q[this.qi], ready = this.voiceDone && this.holdT <= 0;
    if (s && t >= (s.at || 0) && ready) {
      this.waitT += dt;
      if (this.waitT >= (s.gap || 0)) {
        this.waitT = 0; this.qi++;
        if (s.line) this.say(s.line, s.who);
        if (s.title) { SFX.powerup(); Game.shake(4); this.titleOn = true; }
        if (s.end) return this.end();
      }
    }
    if (this.titleOn) this.title = Math.min(1, this.title + dt * 1.5);
    if (t > 60) this.end();
    this.flash = Math.max(0, this.flash - dt * 1.2);
    FX.update(dt);
  },
  release(w, x, y) { this.words.push({ w, x, y, vx: 90 + Math.random() * 260, vy: -140 - Math.random() * 160, t: 0, m: Math.random() < 0.5 }); },
  end() {
    if (!this.active) return;
    const e = this.e;
    this.active = false; this.letter = 0; this.zoom = 1; this.sat = 0; this.text = null;
    e.state = 'free'; e.unmask = 1; e.caps = 0; e.greetT = 8; e.crack = 0; Ents.types.king.box(e);
    const H = Save.data.heart; H.flame = Math.max(1, H.flame | 0); Save.data.met.kingEnd = true; Save.write();
    Music.setDrone(false); Music.normal();
    for (const w of ['VOICE', 'FLAME']) { if (!Game.wordsSeen.has(w)) { Game.wordsSeen.add(w); Game.learnedOrder.push(w); } Game.grimoireWord(w, 'THE SILENT KING'); }
    if (Game.state === 'cinematic') Game.state = 'play';
    Cam.focusX = (e.cx + P.cx) / 2; Cam.focusT = 2;
    Game.clearInput();
    KingPanel.open(true);
  },
  // no mundo (com o zoom da cena): a palavra HELLO, os cacos da máscara e as palavras que voltam para a cidade
  drawWorld(ctx, camX, camY, t) {
    if (!this.active) return;
    const e = this.e;
    Ents.types.king.draw(ctx, e, e.x - camX, e.y - camY);   // em cor, por cima do mundo sem cor
    if (this.hello > 0 && this.hello < 1) {
      const k = this.hello, kk = k * k * (3 - 2 * k), sx = P.cx - camX, sy = P.y - 30 - camY, tx = e.cx - camX, ty = e.cy - 42 - camY;
      const x = lerp(sx, tx, kk), y = lerp(sy, ty, kk) - Math.sin(k * Math.PI) * 70;
      R.draw(R.glow('m', 60), x, y, 1.4, 0.7, true);
      R.draw(R.text('HELLO', '900 30px Orbitron, Inter, sans-serif', '#ffffff', 'rgba(217,70,239,1)', 16), x, y, 1.3 - 0.5 * kk, 1);
    }
    for (const s of this.shards) { ctx.save(); ctx.translate(s.x - camX, s.y - camY); ctx.rotate(s.r); ctx.beginPath(); ctx.moveTo(-s.s, -s.s * 0.4); ctx.lineTo(s.s, -s.s * 0.7); ctx.lineTo(s.s * 0.3, s.s); ctx.closePath(); ctx.fillStyle = 'rgba(233,229,255,0.9)'; ctx.fill(); ctx.restore(); }
    for (const w of this.words) {
      const a = Math.min(1, w.t * 3) * Math.max(0, 1 - w.t / 4);
      R.draw(R.text(w.w, '800 13px Orbitron, Inter, sans-serif', '#ffffff', w.m ? 'rgba(217,70,239,0.95)' : 'rgba(34,211,238,0.95)', 8), w.x - camX, w.y - camY, 1, a);
    }
  },
  drawScreen(ctx) {
    if (!this.active) return;
    const W = CFG.VIEW_W, H = CFG.VIEW_H, bar = 62 * this.letter;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
    if (this.title > 0) {
      R.draw(R.text(FINALE.title.en, '900 40px Orbitron, Inter, sans-serif', '#ffffff', 'rgba(34,211,238,1)', 20), W / 2, 130, 1 + (1 - this.title) * 0.4, this.title);
      R.draw(R.text(FINALE.title.pt, '600 11px Orbitron, Inter, sans-serif', wa(0.75), null, 0), W / 2, 166, 1, this.title);
    }
    if (this.text) {
      const kt = Math.min(1, this.textT * 3), king = this.who === 'door';
      R.draw(R.text(king ? 'THE KING' : 'ECHO', '700 10px Orbitron, Inter, sans-serif', king ? ca(0.9) : 'rgba(240,171,252,0.95)', null, 0), W / 2, H - bar - 78, 1, kt);
      R.draw(R.text(this.text.en, '700 20px Orbitron, Inter, sans-serif', '#ffffff', king ? 'rgba(34,211,238,0.9)' : 'rgba(217,70,239,0.9)', 12), W / 2, H - bar - 52, 1, kt);
      if (this.text.pt) R.draw(R.text(this.text.pt, '400 13px Inter, sans-serif', wa(0.78), null, 0), W / 2, H - bar - 26, 1, kt);
    }
    if (this.flash > 0) { ctx.fillStyle = `rgba(245,243,255,${this.flash.toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
  },
};

/* ---------- o atril depois do fim: ↑ READ abre a história de novo (e a escalada da Chama) ---------- */
Castle.useThrone = function (d) {
  if (d.id !== 'throne' || !King.ent || King.ent.state !== 'free') return false;
  KingPanel.open(false); return true;
};
// fechar o painel pela 1ª vez: a saída atrás do trono (o caminho de volta)
Castle.openHome = function () {
  if (Ents.list.some(o => o.type === 'goal' && !o.dead)) return;
  const c = THRONE.c1 - 3, r = THRONE.floor - 1;   // entre o trono e a parede
  Ents.spawn('goal', { c, r, opts: { exit: 'normal' } });
  SFX.doorOpen(); SFX.choir(2); Game.shake(3); FX.burst((c + 2) * TS, r * TS, 60, 'c', 300, { life: 1, g: -60 });
  Cam.focusX = (c + 2) * TS; Cam.focusT = 1.6;
  if (Game.echoBorn) Game.later(0.6, () => Echo.talk(ECHO.lines.flame.concat(ECHO.lines.kingFree)));
};

/* ---------- O REI: a história, as perguntas, a revisão e a escalada da Chama (no painel do Baú) ---------- */
const KingPanel = {
  st: null, showPt: false, timers: [], first: false,
  open(first) {
    this.first = !!first; Game.state = 'king'; P.vx = 0;
    this.st = { step: first ? 'story' : 'flame', q: 0, rev: this.pickReview(), r: 0, rung: 0, fell: false };
    this.showPt = !!Save.data.assist.subtitles;
    $('ckind').textContent = 'THE SILENT KING'; $('chest').classList.add('on', 'citymap'); $('chest').classList.remove('dim');
    $('ckeys').textContent = '← → CHOOSE · ENTER OK · H TRANSLATION · ESC CLOSE';
    Music.set({ perc: 0, organ: 0.3, bass: 0.5 });
    this.render();
  },
  close() {
    this.stop(); Voice.stop();
    $('chest').classList.remove('on', 'citymap'); $('ckind').textContent = 'MEMORY CHEST';
    if (Game.state === 'king') { Game.state = 'play'; Music.normal(); }
    Game.clearInput();
    if (this.first) { this.first = false; Castle.openHome(); }
  },
  stop() { for (const k of this.timers) clearTimeout(k); this.timers = []; },
  later(ms, fn) { this.timers.push(setTimeout(fn, ms)); },
  key(e) {
    const c = e.code;
    if (c === 'Escape') { if (this.st.step !== 'climb' || document.querySelector('#chest .copt[disabled]')) this.close(); return; }
    if (c === 'KeyH') { this.showPt = !this.showPt; SFX.ui(); document.querySelectorAll('#chest [data-pt]').forEach(el => { el.textContent = this.showPt ? el.dataset.pt : ''; }); return; }
    UI.menuKey(e);
  },
  pt(text) { return CityMap.pt.call(this, text); },
  btn(label, act, cls = '') { return `<button class="btn ${cls}" data-a="${act}">${label}</button>`; },
  tiers() { const lv = Save.data.heart.flame | 0; return `<div class="c-row">${FINALE.tiers.map((c, i) => `<div class="e-tier${i < lv ? ' on' : ''}"><i></i><span class="n">${c.name}</span><span class="d">${c.info}</span></div>`).join('')}</div>`; },
  go(step, extra = {}) { Object.assign(this.st, { step }, extra); this.render(); },
  // as opções em ordem embaralhada (a mesma enquanto a pergunta estiver na tela): a certa não fica sempre no mesmo lugar
  opts(key, options, act) {
    const P0 = this.st.perm || (this.st.perm = {});
    const ord = P0[key] || (P0[key] = options.map((_, i) => i).sort(() => Math.random() - 0.5));
    return `<div class="c-opts tight">${ord.map(i => `<button class="btn copt" data-a="${act}" data-i="${i}">${options[i]}</button>`).join('')}</div>`;
  },
  hl(s) { return s.replace(/\b(was|were|could|can|is|am|are)\b/gi, '<b>$1</b>'); },
  // o castelo escolhe o que revisar: as duas habilidades do Mundo 1 em que o jogador mais errou
  pickReview() { return Notebook.weakest(2).map(k => ({ k, item: FINALE.review[k][(Save.data.met['rev_' + k] | 0) % FINALE.review[k].length] })); },
  render() {
    const st = this.st, body = $('cbody'), F = FINALE, lv = Save.data.heart.flame | 0;
    this.stop();
    $('csteps').innerHTML = ['story', 'quiz', 'review', 'climb'].map((s, i, a) => { const cur = { flame: 'climb', done: 'climb' }[st.step] || st.step, ci = a.indexOf(cur); return `<i class="${i < ci ? 'done' : i === ci ? 'on' : ''}"></i>`; }).join('');
    $('cpower').innerHTML = lv > 0 ? [1, 2, 3, 4].map(i => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('') : '';
    $('cpower').style.display = $('cpower').innerHTML ? 'flex' : 'none';
    let h = '';
    if (st.step === 'story') {
      h = `<div class="c-title">${F.story.title}</div><div class="c-sub">${F.story.intro.en}</div>${this.pt(F.story.intro.pt)}
        <div class="cm-lines">${F.story.lines.map((l, i) => `<button class="btn cm-line" data-a="line" data-i="${i}">${this.hl(l.en)}${l.fresh ? ' <b class="e-new">NEW</b>' : ''}</button>`).join('')}</div>
        ${this.pt(F.story.lines.map(l => l.pt).join(' · '))}
        <div class="c-actions">${this.btn('▶ LISTEN', 'hear', 'small')}${this.btn('QUESTIONS →', 'quiz', 'primary')}</div>`;
    } else if (st.step === 'quiz' || st.step === 'review') {
      const quiz = st.step === 'quiz', r = quiz ? F.quiz[st.q] : st.rev[st.r].item, n = quiz ? F.quiz.length : st.rev.length, i = quiz ? st.q : st.r;
      const head = quiz ? `QUESTION ${i + 1} / ${n} · THE STORY` : `THE CASTLE REMEMBERS · ${i + 1} / ${n} · ${F.skills[st.rev[st.r].k].name}`;
      h = `<div class="c-sub">${head}</div>${!quiz && i === 0 ? this.pt('O castelo lembra o que foi mais difícil para você no Mundo 1. Errar aqui não tem castigo: tente de novo.') : ''}
        <div class="c-q">${r.q.replace('___', '<b>___</b>')}</div>
        ${this.opts(st.step + (quiz ? st.q : st.r), r.options, 'opt')}<div class="c-ev" id="cev"></div><div class="c-actions" id="cnext"></div>`;
    } else if (st.step === 'flame') {
      const C = F.tiers[Math.max(0, lv - 1)];
      h = `<div class="c-title chal">${C.name}</div><div class="c-sub">The Heart has a flame now. Climb higher: every right answer makes the flame stronger. One try each. A wrong answer ends the climb, but you keep your flame.</div>
        ${this.pt('O Coração ganhou a CHAMA DA FÊNIX: uma vez por fase, você renasce onde caiu, sem perder vida (do Mundo 2 em diante e nas fases que você já terminou). Suba: cada acerto fortalece a chama. Uma tentativa por pergunta; errar encerra, mas a chama fica.')}
        ${this.tiers()}
        <div class="c-actions">${lv < F.tiers.length ? this.btn('CLIMB ↑', 'climb', 'primary') : ''}${this.btn('← READ AGAIN', 'story', 'small')}${this.btn('CLOSE', 'close', lv >= F.tiers.length ? 'primary' : '')}</div>`;
    } else if (st.step === 'climb') {
      const r = F.climb[st.rung];
      h = `<div class="c-sub">STEP ${st.rung + 1} / ${F.climb.length} · LEVEL ${r.level} · ${F.tiers[Math.max(0, lv - 1)].name}</div>
        <div class="c-q">${r.q.replace('___', '<b>___</b>')}</div>
        ${this.opts('climb' + st.rung, r.options, 'rung')}<div class="c-ev" id="cev"></div><div class="c-actions" id="cnext"></div>`;
    } else if (st.step === 'done') {
      const C = F.tiers[lv - 1];
      h = `<div class="c-title chal">${C.name}</div><div class="c-sub">${C.pt}. ${C.info}</div>${this.pt('A Chama da Fênix vale do Mundo 2 em diante e nas fases que você já terminou.')}
        ${this.tiers()}
        <div class="c-actions">${lv < F.tiers.length ? this.btn('CLIMB AGAIN ↑', 'climb') : ''}${this.btn('CLOSE', 'close', 'primary')}</div>`;
    }
    body.innerHTML = h;
    body.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => this.act(b.dataset.a, b)));
    if (st.step === 'story') this.read();
    if (st.step === 'quiz') this.later(250, () => Voice.say(F.quiz[st.q].q, 'story', { cut: true }));   // o narrador lê a pergunta
    this.later(30, () => { const f = body.querySelector('.btn.primary') || body.querySelector('.copt') || body.querySelector('.btn'); if (f) f.focus({ preventScroll: true }); });
  },
  read() {
    for (const w of ['SING', 'HAPPY', 'AFRAID']) { if (!Game.wordsSeen.has(w)) { Game.wordsSeen.add(w); Game.learnedOrder.push(w); } Game.grimoireWord(w, FINALE.story.title); }
    const rows = [...document.querySelectorAll('#chest .cm-line')], L = FINALE.story.lines;
    L.forEach((l, i) => this.later(300 + i * 3000, () => { rows.forEach((el, j) => el.classList.toggle('say', j === i)); Voice.say(l.en, 'story', { cut: true }); }));
    this.later(300 + L.length * 3000, () => rows.forEach(el => el.classList.remove('say')));
  },
  act(a, el) {
    const st = this.st, F = FINALE;
    if (a === 'story') { SFX.ui(); return this.go('story'); }
    if (a === 'hear') { this.stop(); return this.read(); }
    if (a === 'line') { const l = F.story.lines[+el.dataset.i]; this.stop(); Voice.say(l.en, 'story', { cut: true }); document.querySelectorAll('#chest .cm-line').forEach(x => x.classList.toggle('say', x === el)); return; }
    if (a === 'quiz') { SFX.ui(); return this.go('quiz', { q: 0 }); }
    if (a === 'opt') return this.check(+el.dataset.i, el);
    if (a === 'nextq') {
      SFX.ui();
      if (st.step === 'quiz') return st.q < F.quiz.length - 1 ? this.go('quiz', { q: st.q + 1 }) : st.rev.length ? this.go('review', { r: 0 }) : this.go('flame');
      return st.r < st.rev.length - 1 ? this.go('review', { r: st.r + 1 }) : this.go('flame');
    }
    if (a === 'climb') { SFX.ui(); return this.go('climb', { rung: 0, fell: false, perm: {} }); }
    if (a === 'rung') return this.answer(+el.dataset.i, el);
    if (a === 'up') { SFX.ui(); return st.rung < F.climb.length - 1 && !st.fell && (Save.data.heart.flame | 0) < F.tiers.length ? this.go('climb', { rung: st.rung + 1 }) : this.go('done'); }
    if (a === 'close') { SFX.ui(); return this.close(); }
  },
  // compreensão e revisão: errar não pune (a prova aparece; tente de novo)
  check(i, el) {
    const st = this.st, quiz = st.step === 'quiz', r = quiz ? FINALE.quiz[st.q] : st.rev[st.r].item;
    if (el.disabled || $('cnext').innerHTML) return;
    const proof = quiz ? `<span style="color:var(--txt-3)">THE STORY ·</span> ${this.hl(FINALE.story.lines[r.line].en)}<br>` : '';
    if (i === r.answer) {
      el.classList.add('right'); SFX.right();
      document.querySelectorAll('#chest .copt').forEach(b => { b.disabled = true; });
      if (!quiz) { Notebook.note(true, st.rev[st.r].k); Save.data.met['rev_' + st.rev[st.r].k] = (Save.data.met['rev_' + st.rev[st.r].k] | 0) + 1; Save.write(); }
      $('cev').innerHTML = proof + `<span style="color:var(--txt-3)">${r.tip}</span>`;
      this.later(350, () => Voice.say(r.q.includes('___') ? r.q.replace('___', r.options[r.answer]) : r.options[r.answer], 'echo', { cut: true }));
      $('cnext').innerHTML = this.btn('NEXT →', 'nextq', 'primary');
      $('cnext').querySelector('button').addEventListener('click', () => this.act('nextq'));
      this.later(30, () => { const b = $('cnext') && $('cnext').querySelector('button'); if (b) b.focus({ preventScroll: true }); });
    } else {
      el.classList.add('wrong'); el.disabled = true; SFX.wrong();
      if (!quiz) Notebook.note(false, st.rev[st.r].k);
      $('cev').innerHTML = (quiz ? 'Look at the story again: ' : 'Try again: ') + '<br>' + proof + `<span style="color:var(--txt-3)">${quiz ? '' : r.tip}</span>`;
      this.later(30, () => { const b = document.querySelector('#chest .copt:not([disabled])'); if (b) b.focus({ preventScroll: true }); });
    }
  },
  answer(i, el) {
    const st = this.st, F = FINALE, r = F.climb[st.rung], opts = [...document.querySelectorAll('#chest .copt')];
    if (opts.some(b => b.disabled)) return;
    opts.forEach(b => { b.disabled = true; });
    const right = i === r.answer, H = Save.data.heart;
    document.querySelector(`#chest .copt[data-i="${r.answer}"]`).classList.add('right');
    if (right) {
      H.flame = Math.min(F.tiers.length, (H.flame | 0) + 1); Save.write(); SFX.powerup();
      const C = F.tiers[H.flame - 1];
      $('cev').innerHTML = `<b>${C.name}</b> · ${C.info}<br><span style="color:var(--txt-3)">${r.tip}</span>`;
    } else {
      el.classList.add('wrong'); SFX.wrong(); st.fell = true;
      $('cev').innerHTML = `The climb ends here. The Heart keeps <b>${F.tiers[Math.max(0, H.flame - 1)].name}</b>.<br><span style="color:var(--txt-3)">${r.tip}</span>`;
    }
    this.later(450, () => Voice.say(r.q.includes('___') ? r.q.replace('___', r.options[r.answer]) : r.options[r.answer], 'echo', { cut: true }));
    const last = st.rung >= F.climb.length - 1 || H.flame >= F.tiers.length;
    $('cnext').innerHTML = this.btn(right && !last ? 'NEXT STEP ↑' : 'FINISH →', 'up', 'primary');
    $('cnext').querySelector('button').addEventListener('click', () => this.act('up'));
    this.later(30, () => { const b = $('cnext') && $('cnext').querySelector('button'); if (b) b.focus({ preventScroll: true }); });
  },
};

/* ---------- A CHAMA DA FÊNIX: uma vez por fase (duas na Chama Viva), a Nexy renasce onde caiu ----------
   Vale do Mundo 2 em diante e nas fases já concluídas (como as outras melhorias): a primeira vez de cada fase é como
   ela foi desenhada. Do buraco, ela volta no último chão seguro; do ferro derretido, logo acima dele. */
const Flame = {
  used: 0, fxT: 0, fx: null,
  reset() { this.used = 0; this.fxT = 0; },
  tier() { return Math.min(FINALE.tiers.length, Save.data.heart.flame | 0); },
  on() { const L = World.level; return this.tier() > 0 && !!L && ((L.world | 0) >= 2 || !!Save.data.cleared[L.id]); },
  charges() { return this.tier() >= 3 ? 2 : 1; },
  left() { return this.on() ? Math.max(0, this.charges() - this.used) : -1; },
  save(pit, surf) {
    if (this.left() <= 0 || Game.state !== 'play' || Game.scene()) return false;
    this.used++;
    P.dropHeld(); Hook.release(false);
    if (pit) { const s = P.lastSafe; P.x = s.x - P.w / 2; P.y = s.y - P.h; Cam.ty = P.y + P.h - CFG.VIEW_H * 0.74; }
    else if (surf != null) P.y = surf - P.h - 4;
    P.px = P.x; P.py = P.y; P.vx = 0; P.vy = -560; P.onGround = false; P.invuln = 2.2; P.spinning = false;
    const tr = this.tier();
    if (tr >= 2) P.aura = true;
    if (tr >= 4) {
      // a explosão da fênix: os inimigos comuns perto caem (chefes e gigantes não)
      const kinds = ['crawler', 'casco', 'flyer', 'thief', 'drone', 'bat', 'moth', 'knight', 'mimic', 'gargoyle'];
      for (const e of Ents.list) if (!e.dead && kinds.includes(e.type) && Math.hypot(e.x + e.w / 2 - P.cx, e.y + e.h / 2 - P.cy) < 5 * TS) Enemy.kill(e, 'pop', e.x > P.x ? 1 : -1);
      EnemyFire.list = EnemyFire.list.filter(b => Math.hypot(b.x - P.cx, b.y - P.cy) > 6 * TS);
    }
    SFX.powerup(); SFX.choir(1); Game.shake(5); Game.hitstop(4);
    FX.burst(P.cx, P.cy, 60, 'm', 340, { life: 1, g: -120 }); FX.burst(P.cx, P.cy, 30, 'c', 220, { life: 0.8, g: -60 });
    this.fxT = 1; this.fx = { x: P.cx, y: P.cy, big: tr >= 4 };
    UI.msg(FINALE.tiers[tr - 1].name, 1800);
    if (Game.echoBorn && !Echo.hidden && !this.told) { this.told = true; Game.later(0.5, () => Echo.talk(ECHO.lines.flameUse)); }
    return true;
  },
  // o anel de fogo do renascer (âmbar e magenta)
  draw(ctx, camX, camY) {
    if (this.fxT <= 0 || !this.fx) return;
    this.fxT = Math.max(0, this.fxT - 1 / 60);
    const k = 1 - this.fxT, x = this.fx.x - camX, y = this.fx.y - camY, r = (this.fx.big ? 5 * TS : 2.4 * TS) * (0.2 + 0.8 * k);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    R.draw(Fort.glowA(48), x, y, 1 + 2 * k, 0.8 * this.fxT, true);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.strokeStyle = `rgba(251,191,36,${(0.9 * this.fxT).toFixed(3)})`; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r * 0.7, 0, Math.PI * 2); ctx.strokeStyle = `rgba(240,171,252,${(0.8 * this.fxT).toFixed(3)})`; ctx.lineWidth = 2; ctx.stroke();
    // as asas de fogo, um instante
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sd * 40 * (0.5 + k), y - 50, x + sd * 70 * (0.5 + k), y - 10); ctx.quadraticCurveTo(x + sd * 40, y - 10, x, y + 6);
      ctx.fillStyle = `rgba(251,146,60,${(0.45 * this.fxT).toFixed(3)})`; ctx.fill();
    }
    ctx.restore();
  },
  // no Coração: uma chama em cima (maior a cada nível)
  drawOnHeart(ctx, x, y, s, t, alpha = 1) {
    const tr = this.tier(); if (!tr) return;
    const h = (9 + tr * 2.4) * s, fy = y - 12 * s, fl = 1 + 0.08 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23);
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, fy); ctx.scale(1, fl);
    R.draw(Fort.glowA(24), 0, -h * 0.4, s * 0.6, 0.7, true);
    ctx.beginPath(); ctx.moveTo(0, -h); ctx.bezierCurveTo(5 * s, -h * 0.55, 7 * s, -h * 0.2, 0, 0); ctx.bezierCurveTo(-7 * s, -h * 0.2, -5 * s, -h * 0.55, 0, -h); ctx.closePath();
    const g = ctx.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, 'rgba(255,241,196,0.95)'); g.addColorStop(0.45, 'rgba(251,146,60,0.95)'); g.addColorStop(1, 'rgba(217,70,239,0.95)');
    ctx.fillStyle = g; ctx.fill();
    ctx.restore();
  },
};

/* ---------- O CADERNO DO ALUNO (Notebook): o que ele acerta e erra nas portas, por habilidade do Mundo 1 ----------
   Só registra (nada muda nas fases): o castelo usa para escolher o que revisar e a tela do Mundo 1 mostra o relatório. */
const Notebook = {
  AT: { '1-1': 'be', '1-2': 'pron', palace: 'past', '1-3': 'prep', fortress: 'can', castle: 'ask' },
  ORDER: ['past', 'prep', 'pron', 'can', 'be', 'ask'],
  skill(L = World.level) { return (L && this.AT[L.id]) || null; },
  note(ok, k = this.skill()) {
    if (!k) return;
    const N = Save.data.notes, n = N[k] || (N[k] = { r: 0, w: 0 });
    if (ok) n.r++; else n.w++;
    Save.write();
  },
  get(k) { return Save.data.notes[k] || { r: 0, w: 0 }; },
  // a chance de errar (com uma contagem de partida: quem não praticou fica no meio)
  score(k) { const n = this.get(k); return (n.w + 1) / (n.r + n.w + 2); },
  weakest(n = 2) { const o = this.ORDER; return o.slice().sort((a, b) => this.score(b) - this.score(a) || o.indexOf(a) - o.indexOf(b)).slice(0, n); },
  // forte (acerta quase sempre), bom, vale revisar, ou ainda não praticou
  level(k) { const n = this.get(k), tot = n.r + n.w; if (!tot) return 'none'; const p = n.r / tot; return p >= 0.8 ? 'strong' : p >= 0.6 ? 'good' : 'review'; },
};

/* ---------- WORLD 1 CLEAR: as palavras do jogador e o caderno (depois da tela de fim do castelo) ---------- */
const WorldClear = {
  done: null, timers: [],
  open(done) {
    this.done = done; Game.state = 'world';
    $('ckind').textContent = 'WORLD 1 CLEAR'; $('chest').classList.add('on', 'citymap', 'world'); $('chest').classList.remove('dim');
    $('ckeys').textContent = 'ENTER OK · TAP A WORD TO LISTEN';
    $('csteps').innerHTML = ''; $('cpower').style.display = 'none';
    const G = Save.data.grimoire.words, words = Object.keys(G).filter(w => WORDS[w]), S = FINALE.skills, H = Save.data.heart;
    const lbl = { strong: ['STRONG', 'você já domina'], good: ['GOOD', 'quase lá'], review: ['REVIEW', 'vale revisar'], none: ['—', 'ainda não praticou'] };
    const rows = Object.keys(S).map(k => {
      const n = Notebook.get(k), tot = n.r + n.w, lv = Notebook.level(k), p = tot ? Math.round(n.r / tot * 100) : 0;
      return `<div class="wc-row ${lv}" title="${S[k].pt} · ${lbl[lv][1]}"><span class="n">${S[k].name}</span><span class="bar"><i style="width:${p}%"></i></span><span class="c">${tot ? n.r + ' ✓ ' + n.w + ' ✗' : ''}</span><span class="v">${lbl[lv][0]}</span></div>`;
    }).join('');
    const strong = Object.keys(S).filter(k => Notebook.level(k) === 'strong').map(k => S[k].name), weak = Object.keys(S).filter(k => Notebook.level(k) === 'review').map(k => S[k].name);
    const powers = [H.best >= 0 ? HEART[H.best].name : '', H.ring ? PALACE.ring.name : '', H.compass ? CITY.compass[H.compass - 1].name : '', H.seal ? FORT.seal.tiers[H.seal - 1].name : '', H.flame ? FINALE.tiers[H.flame - 1].name : ''].filter(Boolean);
    $('cbody').innerHTML = `<div class="c-title chal">HELLO WORLD</div>
      <div class="c-sub">You started with one word: HELLO. Now you have ${words.length} words. <span style="color:var(--txt-3)">· Você começou com uma palavra. Agora tem ${words.length}: toque numa para ouvir.</span></div>
      <div class="wc-words">${words.map(w => `<button class="btn wc-w ${WORDS[w].cls || ''}" data-w="${w}">${w}</button>`).join('')}</div>
      <div class="c-sub" style="margin-top:6px">THE NOTEBOOK OF NEXY <span style="color:var(--txt-3)">· o seu caderno do Mundo 1: acertos (✓) e erros (✗) nas portas</span></div>
      <div class="wc-rows">${rows}</div>
      <div class="c-sub">${strong.length ? 'Você já domina: <b style="color:var(--cy)">' + strong.join(', ') + '</b>. ' : ''}${weak.length ? 'Vale revisar: <b style="color:var(--mag-hi)">' + weak.join(', ') + '</b> (as fases continuam abertas no mapa).' : ''}</div>
      ${powers.length ? `<div class="c-sub" style="font-size:12px">THE HEART · ${powers.join(' · ')}</div>` : ''}
      <div class="c-sub" style="font-size:11px;opacity:.55">NEXY ENGLISH WORLD · WORLD 1 · ${LEGAL.studio}</div>
      <div class="c-actions"><button class="btn primary" data-a="map">TO THE MAP →</button></div>`;
    $('cbody').querySelectorAll('.wc-w').forEach(b => b.addEventListener('click', () => { const w = WORDS[b.dataset.w]; Voice.say(w ? w.say : b.dataset.w, 'echo', { cut: true }); }));
    $('cbody').querySelector('[data-a="map"]').addEventListener('click', () => this.close());
    SFX.choir(2);
    setTimeout(() => { Voice.say('Hello, world!', 'echo', { cut: true }); const b = $('cbody').querySelector('[data-a="map"]'); if (b) b.focus({ preventScroll: true }); }, 60);
  },
  close() {
    Voice.stop(); $('chest').classList.remove('on', 'citymap', 'world'); $('ckind').textContent = 'MEMORY CHEST';
    Game.state = 'clear';
    const f = this.done; this.done = null; if (f) f();
  },
  key(e) { if (e.code === 'Escape') return this.close(); UI.menuKey(e); },
};
