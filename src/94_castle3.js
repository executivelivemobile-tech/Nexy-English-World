/* ============================== O CASTELO, PARTE 3: a Sala das Lembranças, o ESPELHO, o BUMERANGUE e o REI DO SILÊNCIO ==============================
   E · A SALA DAS LEMBRANÇAS: a caixinha de música do Rei está escondida numa das coisas da sala (sorteado: CASTLE.memory).
   Em cada coisa, ↑ pergunta ao espelho: IS IT UNDER THE BED? O espelho só diz YES ou NO; a coisa certa com a palavra
   errada faz a Echo dizer "quase" (pensar como num jogo de adivinhação). Achou: a música toca, o espelho conta que ONTEM o
   Rei PODIA cantar (COULD) e a porta do trono sobe. Achou com até 2 perguntas: uma vida. Sem inglês: o pulso faz a coisa
   certa brilhar quando ela passa perto, e aí ↑ procura sem perguntar.
   Os poderes novos (vão para o arsenal): o ESPELHO (F levanta: o tiro que bater volta para quem atirou) e o BUMERANGUE (F
   joga o "?": vai, acerta e volta trazendo o que pegou).
   F · O REI DO SILÊNCIO: 3 rodadas (KING.rounds). Ele não tem voz: quem responde é o castelo (a voz antiga das portas).
   1) a mentira I AM BIG: ele cresce e solta ondas e cacos → ARE YOU BIG? → NO... I AM NOT: ele encolhe e cai. Sem inglês:
   a luminária derrubada nele (gancho) ou os cacos devolvidos pelo espelho. 2) ele some → WHERE ARE YOU? → o castelo diz o
   esconderijo (escutar) e, chegando lá, ele aparece e cai. Sem inglês: o pulso mostra o brilho dele. 3) ele leva a Echo →
   WHO ARE YOU? (a pergunta inteira, sem dicas) → I... I AM... e a máscara racha. Sem inglês: quebrar as 5 cápsulas da
   coroa. A música começa só com o tambor e cada pergunta certa (ou rodada vencida) devolve um instrumento. */
Object.assign(Castle, {
  setup3() {
    const pairs = []; for (const n in CASTLE.memory.things) for (const p of CASTLE.memory.things[n]) pairs.push([n, p]);
    this.memSpot = this.forceMemory || pairs[Math.floor(Math.random() * pairs.length)]; this.memAsked = 0; this.memFound = false;
  },
  mirrorPos() { const m = Ents.list.find(q => q.type === 'decor' && q.opts.kind === 'mirrorwall'); return m ? { x: m.x + m.w / 2, y: m.y - 6 } : { x: P.cx, y: P.y - 90 }; },
  memoryAnswer(d, r) {
    const e = d.ent, [n, p] = this.memSpot, m = this.mirrorPos(); this.memAsked++;
    this.mirrorK = 1.4;
    if (r.noun === n && r.prep === p) { this.say(m.x, m.y, CASTLE.memory.yes, { col: 'c' }); Game.later(1.2, () => this.musicBox(e)); return; }
    this.say(m.x, m.y, CASTLE.memory.no, { col: 'm' }); if (e) e.shake = 0.6;
    if (Game.echoBorn) Game.later(0.5, () => Echo.talk(r.noun === n ? ECHO.lines.memoryNear : ECHO.lines.memoryFar));
  },
  musicBox(e) {
    if (this.memFound || !e) return;
    this.memFound = true; Hints.mark('music');
    Ents.spawn('musicbox', { x: e.x + 16 - 12, y: e.y - 4, quick: this.memAsked > 0 && this.memAsked <= CASTLE.memory.quick });
  },
  // o outro caminho: o pulso fez a coisa certa brilhar; ↑ procura sem perguntar
  useThing(d) { const e = d.ent; if (!e || e.type !== 'thing' || !(e.ping > 0) || this.memFound || e.opts.noun !== this.memSpot[0]) return false; this.musicBox(e); return true; },
  ping3() {
    if (!this.active() || !this.memSpot || this.memFound) return false;
    const e = Ents.list.find(q => q.type === 'thing' && q.opts.noun === this.memSpot[0]);
    if (!e || Math.hypot(e.x + 16 - Echo.x, e.y + 16 - Echo.y) > EchoPulse.R) return false;
    e.ping = 3; Echo.talk(ECHO.lines.found); return true;
  },
});

/* ---------- as coisas da sala: o ponto de perguntar (o desenho é do enfeite); perto, a pergunta aparece em cima ---------- */
Ents.reg('thing', {
  layer: 'back',
  init(e) {
    e.w = 32; e.h = 32; e.x = e.c * TS; e.y = e.r * TS; e.shake = 0; e.ping = 0;
    const id = e.opts.door;
    World.doors[id] = { id, def: World.level.doors[id], kind: 'pedestal', x: e.x, y: e.y, w: 32, h: 32, open: false, opening: 0, errors: 0, read: true, hint: false, morph: 0, ent: e };
  },
  update(e, dt) { e.shake = Math.max(0, e.shake - dt * 1.4); if (e.ping > 0) e.ping -= dt; },
  draw(ctx, e, x, y) {
    const d = World.doors[e.opts.door], near = Math.abs(P.cx - (e.x + 16)) < 70 && Math.abs(P.y + P.h - (e.y + 32)) < 40;
    if (e.ping > 0) { R.draw(R.glow('m', 44), x + 16, y + 4, 1.3, 0.6 * Math.min(1, e.ping), true); R.draw(R.text('?', '900 16px Orbitron, Inter, sans-serif', '#ffffff', 'rgba(217,70,239,1)', 8), x + 16, y - 10 + Math.sin(e.t * 6) * 3, 1, Math.min(1, e.ping)); }
    if (near && d && Game.state === 'play' && !Castle.memFound) {
      const ms = Doors.moldSprite(d), sx = e.shake > 0 ? Math.sin(e.t * 60) * 2 * e.shake : 0;
      rrect(ctx, x + 16 - ms.w / 2 + 4 + sx, y - 74, ms.w - 8, 34, 8); ctx.fillStyle = 'rgba(6,4,10,0.85)'; ctx.fill(); ctx.strokeStyle = VIOLET(0.5); ctx.lineWidth = 1; ctx.stroke();
      R.draw(ms, x + 16 + sx, y - 57, 1, 1);
    }
  },
});
// A CAIXINHA DE MÚSICA DO REI: sobe da coisa, abre, toca a melodia de ontem; a porta do trono sobe
Ents.reg('musicbox', {
  layer: 'front',
  init(e) { e.w = 24; e.h = 18; e.y0 = e.y; e.played = false; },
  update(e, dt) {
    e.y = e.y0 - Math.min(1, e.t / 0.6) * 34 + Math.sin(e.t * 2) * 2;
    if (!e.played && e.t > 0.7) {
      e.played = true; this.song();
      const m = Castle.mirrorPos(); Game.later(1.6, () => { Castle.mirrorK = 2.4; Castle.say(m.x, m.y, CASTLE.memory.song, { col: 'c' }); });
      Game.later(3.4, () => { World.setTarget('thronegate', 'small'); SFX.doorOpen(); Game.shake(3); UI.msg('THE THRONE IS OPEN', 2000); if (Game.echoBorn) Game.later(0.6, () => Echo.talk(ECHO.lines.musicBox)); });
      if (e.quick) Game.later(2.2, () => { Ents.spawn('life', { x: e.x + 12, y: e.y, baseY: e.y - 30, emerge: true }); UI.msg('SHARP MIND! 1 UP', 1800); });
      for (const w of ['COULD', 'KING']) { if (!Game.wordsSeen.has(w) && WORDS[w]) { Game.wordsSeen.add(w); Game.learnedOrder.push(w); } Game.grimoireWord(w, CASTLE.memory.song.en); }
    }
    if (e.played && Math.random() < 0.12) FX.add(e.x + 12, e.y, { vx: (Math.random() - 0.5) * 40, vy: -50 - Math.random() * 30, life: 1.2, size: 1.4, c: Math.random() < 0.5 ? 'm' : 'c', g: -20 });
  },
  // a melodia de ontem (uma canção de ninar em Fá menor, num timbre de caixinha)
  song() {
    const A = AudioSys; if (!A.ctx || A.muted) return;
    const notes = [77, 80, 84, 82, 80, 77, 75, 77, 80, 72], t = A.t;
    notes.forEach((n, i) => { tone('sine', midi(n + 12), t + i * 0.26, 0.6, 0.05, { verb: true }); tone('triangle', midi(n), t + i * 0.26, 0.4, 0.03, { verb: true }); });
  },
  draw(ctx, e, x, y) {
    const k = Math.min(1, e.t / 0.6), open = Math.min(1, Math.max(0, (e.t - 0.6) * 3));
    R.draw(Fort.glowA(40), x + 12, y + 8, 1.3, 0.6 * k, true);
    rrect(ctx, x, y + 6, 24, 12, 2); ctx.fillStyle = '#2a1a10'; ctx.fill(); ctx.strokeStyle = AMBER(0.8); ctx.lineWidth = 1; ctx.stroke();
    ctx.save(); ctx.translate(x, y + 6); ctx.rotate(-open * 1.2); rrect(ctx, 0, -4, 24, 4, 1); ctx.fillStyle = '#3a2414'; ctx.fill(); ctx.strokeStyle = AMBER(0.8); ctx.stroke(); ctx.restore();
    if (open > 0) { const a = e.t * 3; ctx.beginPath(); ctx.ellipse(x + 12, y + 2 - open * 6, 3, 6 * open, a % Math.PI, 0, Math.PI * 2); ctx.fillStyle = 'rgba(240,171,252,0.9)'; ctx.fill(); }
  },
});

/* ============================== OS PODERES NOVOS: O ESPELHO E O BUMERANGUE ============================== */
// O ESPELHO: F levanta o espelho por um instante; o tiro inimigo que bater nele volta (vira tiro da Nexy: machuca quem atirou)
const MirrorPower = {
  upT: 0, cool: 0,
  reset() { this.upT = 0; this.cool = 0; },
  raise() {
    if (Game.state !== 'play' || P.dead || this.cool > 0) return false;
    this.upT = 0.75; this.cool = 1.05; SFX.shimmer(); return true;
  },
  update(dt) {
    if (this.upT > 0) this.upT -= dt; if (this.cool > 0) this.cool -= dt;
    if (!(this.upT > 0) || P.power !== 'mirror' || P.dead) return;
    const mx = P.cx + P.facing * 18, my = P.cy - 4;
    for (const b of EnemyFire.list) {
      if (b.friendly || b.life <= 0 || Math.hypot(b.x - mx, b.y - my) > 34) continue;
      b.vx = -b.vx * 1.25; b.vy = -b.vy * 1.25; b.friendly = true; b.life = 2.6;
      if (Math.abs(b.vx) < 60) b.vx = P.facing * 260;
      SFX.clang(); FX.burst(b.x, b.y, 14, 'm', 180, { life: 0.4, g: 0 });
    }
  },
  draw(ctx, camX, camY, a) {
    if (P.power !== 'mirror' || P.dead) return;
    const up = this.upT > 0, x = lerp(P.px, P.x, a) + P.w / 2 + P.facing * (up ? 18 : 12) - camX, y = lerp(P.py, P.y, a) + P.h * 0.45 - camY;
    if (up) R.draw(R.glow('m', 40), x, y, 1.2, 0.7, true);
    ctx.save(); ctx.translate(x, y); ctx.scale(up ? 1 : 0.55, up ? 1 : 0.55);
    ctx.beginPath(); ctx.ellipse(0, 0, 6, 16, 0, 0, Math.PI * 2);
    const g = ctx.createLinearGradient(-6, -16, 6, 16); g.addColorStop(0, '#f5f3ff'); g.addColorStop(0.5, '#a78bfa'); g.addColorStop(1, '#22d3ee');
    ctx.fillStyle = g; ctx.globalAlpha = up ? 0.95 : 0.7; ctx.fill(); ctx.strokeStyle = AMBER(0.9); ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  },
};
// O BUMERANGUE: o "?" vai (desacelerando), acerta quem encontrar e volta para a Nexy trazendo o que pegou no caminho
const Boomer = {
  throw() {
    if (Game.state !== 'play' || P.dead || Ents.list.some(e => e.type === 'boomer' && !e.dead)) return false;
    Ents.spawn('boomer', { x: P.cx - 10 + P.facing * 10, y: P.y + 12, dir: P.facing }); SFX.swing(); return true;
  },
};
Ents.reg('boomer', {
  layer: 'front',
  init(e) { e.w = 20; e.h = 20; e.back = false; e.hits = []; e.carry = []; },
  update(e, dt) {
    const OUT = 0.55;
    if (!e.back) {
      e.x += e.dir * 360 * (1 - e.t / (OUT + 0.15)) * dt;
      if (e.t > OUT || World.solidStatic(Math.floor((e.x + 10 + e.dir * 10) / TS), Math.floor((e.y + 10) / TS))) e.back = true;
    } else {
      const dx = P.cx - (e.x + 10), dy = P.cy - (e.y + 10), d = Math.hypot(dx, dy) || 1;
      if (d < 18 || P.dead) { e.dead = true; return; }
      const v = Math.min(d, (360 + e.t * 120) * dt); e.x += dx / d * v; e.y += dy / d * v;
    }
    const box = { x: e.x, y: e.y, w: e.w, h: e.h };
    for (const o of Ents.list) {
      if (o.dead || o === e || e.hits.includes(o)) continue;
      // o que dá para trazer: orbes, letras, palavras, vidas, poderes, a chave
      if (['orb', 'letter', 'capsule', 'life', 'powerup', 'key'].includes(o.type) && overlap(box, o)) { if (!e.carry.includes(o)) e.carry.push(o); continue; }
      if (o.shootable) { if (overlap(box, o) && Ents.types[o.type].shot(o, 1, { x: e.x + 10, y: e.y + 10, vx: e.dir, vy: 0 })) { e.hits.push(o); e.back = true; } continue; }
      if (o.enemy && o.type !== 'giant' && o.state !== 'dying' && o.state !== 'flat' && overlap(box, o)) { e.hits.push(o); Enemy.kill(o, 'pop', e.dir); SFX.crush(); }
    }
    for (const o of e.carry) if (!o.dead) { o.x = e.x + 10 - o.w / 2; o.y = e.y + 10 - o.h / 2; if (o.baseY != null) o.baseY = o.y; }
  },
  draw(ctx, e, x, y) {
    R.draw(R.glow('m', 22), x + 10, y + 10, 1, 0.8, true);
    ctx.save(); ctx.translate(x + 10, y + 10); ctx.rotate(e.t * 16 * e.dir);
    R.draw(R.text('?', '900 20px Orbitron, Inter, sans-serif', '#ffffff', 'rgba(217,70,239,1)', 8), 0, 0, 1, 1);
    ctx.restore();
  },
});

/* ============================== O REI DO SILÊNCIO ============================== */
const THRONE = { c0: 330, c1: 377, floor: 16 };
const King = {
  ent: null, waves: [], answered: 0,
  reset() { this.ent = null; this.waves = []; this.answered = 0; this.caged = false; },
  R() { return KING.rounds; },
  round(e = this.ent) { return this.R()[Math.min(e ? e.round : 0, this.R().length - 1)]; },
  fighting(e = this.ent) { return !!e && ['fight', 'stun', 'hidden', 'rise', 'shrink'].includes(e.state); },
  inArena() { const c = P.cx / TS; return c >= THRONE.c0 && c <= THRONE.c1 + 1; },
  floorY() { return THRONE.floor * TS; },
  // o atril: a pergunta desta rodada (na 3ª, sem dicas: a Echo foi levada)
  live(def) {
    if (this.ent && this.ent.round >= 3) return this.liveFinal(def);   // ajoelhado: a primeira palavra (FINALE.give)
    const e = this.ent, i = e ? Math.min(e.round, 2) : 0, r = this.R()[i];
    def.inscription = r.lie; def.mold = r.mold.slice();
    def.accept = [{ words: r.answer.slice(), result: { type: 'ask', target: 'king', round: i } }];
    const n = r.mold.filter(t => t === '_').length, any = Array.from({ length: n }, () => '*');
    def.enact = r.tips ? Object.keys(r.tips).filter(k => k !== '*').map(k => ({ words: [k], result: { type: 'silent', target: 'king', tip: r.tips[k] } })).concat([{ words: any, result: { type: 'silent', target: 'king', tip: r.tips['*'] } }])
      : [{ words: any, result: { type: 'silent', target: 'king' } }];
  },
  speak(e, line, o) { Castle.say(e.cx, e.cy - 70 * e.scale - 20, line, Object.assign({ col: 'c' }, o)); },
  wake(e, quiet) {
    if (e.state !== 'sleep') return;
    e.state = 'wake'; e.stateT = quiet ? 0.2 : 1.8; SFX.roar(); SFX.warDrum(); Game.shake(6); Cam.focusX = e.cx; Cam.focusT = 2;
    Music.fight('king', 0); Game.registerCreature('KING');
    for (const w of ['KING', 'THRONE']) { if (!Game.wordsSeen.has(w)) { Game.wordsSeen.add(w); Game.learnedOrder.push(w); } Game.grimoireWord(w, null); }
    if (Game.echoBorn && !quiet) Game.later(1.2, () => Echo.talk(ECHO.lines.kingWake.concat(ECHO.lines.kingBig)));
  },
  // a pergunta certa no atril: o castelo responde por ele (a verdade)
  answer(d, r) {
    const e = this.ent;
    if (r.round === 3) { if (e && e.state === 'kneel') KingScene.start(e); return; }   // HELLO!: a cena do fim do Mundo 1
    if (!e || r.round !== e.round || e.state === 'kneel' || e.state === 'break') return;
    if (e.state === 'sleep') this.wake(e, true);
    Hints.mark('throne');
    if (e.round === 0) {
      if (e.big < 0.5 || e.state === 'stun' || e.state === 'shrink') return;
      this.speak(e, KING.rounds[0].reply);
      this.answered = Math.max(this.answered, 1);
      Game.later(1.4, () => { if (e.round === 0 && e.state !== 'stun') this.shrink(e, true); });
    } else if (e.round === 1) {
      if (e.state !== 'hidden') return;
      const h = KING.hides[e.hide]; Castle.say(h.c * TS + 16, this.floorY() - 150, h, { col: 'c', listen: true });
      e.told = true; this.answered = Math.max(this.answered, 2);
    } else {
      this.speak(e, KING.rounds[2].reply); this.answered = 3;
      Game.later(2.2, () => this.breakMask(e));
    }
  },
  // NO... I AM NOT: a mentira se desfaz, ele encolhe e cai (a luz da pergunta já fere)
  shrink(e, light) {
    e.state = 'shrink'; e.stateT = 0.9; SFX.shrink(); SFX.impact(); Game.shake(6); Game.hitstop(4);
    FX.burst(e.cx, e.cy, 50, 'm', 300, { life: 0.9, g: 0 });
    e.light = light;
  },
  stun(e, sec) {
    e.state = 'stun'; e.stateT = sec; e.vy = 0; e.landed = false;
    if (e.light) { e.light = false; this.damage(e, KING.light, 'light'); }
    if (Game.echoBorn && !Echo.hidden) Game.later(0.4, () => Echo.talk(e.round === 1 ? ECHO.lines.kingFound : ECHO.lines.kingDown));
  },
  damage(e, n, src) {
    if (!this.fighting(e) || e.iT > 0 || e.round >= 2) return false;
    if (e.state !== 'stun' && src !== 'mirror' && src !== 'light') return false;
    if (src === 'mirror' && e.state !== 'stun') n = 1;
    e.hp -= n; e.iT = 0.3; e.hitT = 0.2; SFX.bossHit(); Game.hitstop(2); Game.shake(2);
    FX.burst(e.cx, e.cy, 16 + n * 6, 'm', 220, { life: 0.5, g: 0 });
    if (e.hp <= 0) this.roundOver(e);
    else if (src === 'mirror' && e.round === 0 && e.hp <= 2 && e.state !== 'stun') this.shrink(e, false);   // sem inglês: os cacos devolvidos também desfazem a mentira
    return true;
  },
  roundOver(e) {
    e.hp = 0; this.waves = []; EnemyFire.list = [];
    e.round++; e.hp = KING.hp; e.told = false; e.pinged = 0; e.light = false;
    e.state = 'rise'; e.stateT = 1.6; SFX.roar(); Game.shake(6); FX.burst(e.cx, e.cy, 40, 'w', 300, { life: 0.8, g: 300 });
    this.answered = Math.max(this.answered, e.round);
  },
  // a 3ª rodada acaba: WHO ARE YOU? (ou as cápsulas da coroa quebradas) e a máscara racha
  breakMask(e) {
    if (e.state === 'break' || e.state === 'kneel') return;
    e.state = 'break'; e.stateT = 2.4; this.waves = []; EnemyFire.list = [];
    SFX.shatter(); SFX.impact(); Game.shake(8); Game.hitstop(6); FX.burst(e.cx, e.cy - 30, 60, 'w', 320, { life: 1, g: 0 });
    this.answered = 3;
  },
  // o outro caminho da 2ª rodada: o pulso da Echo mostra o brilho do Rei escondido
  ping() {
    const e = this.ent; if (!e || e.state !== 'hidden') return false;
    if (Math.abs(e.cx - Echo.x) > EchoPulse.R) return false;
    e.pinged = 3; Echo.talk(ECHO.lines.found); return true;
  },
  // a luminária derrubada nele (o outro caminho da 1ª rodada)
  under(l) { const e = this.ent; return !!e && e.round === 0 && e.state === 'fight' && Math.abs(e.cx - (l.x + l.w / 2)) < 2.4 * TS; },
  lampHit() { const e = this.ent; if (e && e.round === 0 && e.state === 'fight') this.shrink(e, false); },
  // morreu: ele volta ao começo da rodada (a rodada fica); a Echo volta
  respawn() {
    const e = this.ent; this.waves = []; EnemyFire.list = [];
    if (this.caged) { this.caged = false; Echo.hidden = false; }
    if (!e || e.state === 'sleep' || e.state === 'kneel' || e.state === 'break' || e.state === 'free') return;
    e.state = 'rise'; e.stateT = 1; e.cx = e.hx; e.cy = e.hy; e.told = false; e.pinged = 0; e.hp = KING.hp; e.light = false;
    if (e.round === 2) e.crown = KING.crown;
  },
  // os cacos de silêncio (tiros escuros que o espelho devolve)
  shard(x, y, tx, ty, sp = 200) { const d = Math.hypot(tx - x, ty - y) || 1; EnemyFire.add(x, y, (tx - x) / d * sp, (ty - y) / d * sp); },
  updateWaves(dt) {
    const fy = this.floorY();
    for (const w of this.waves) {
      w.x += w.dir * 240 * dt; w.life -= dt;
      if (!P.dead && Math.abs(P.cx - w.x) < 14 && P.y + P.h >= fy - 3 && P.onGround) P.hurt();
      if (World.solidStatic(Math.floor((w.x + w.dir * 8) / TS), THRONE.floor - 1)) w.life = 0;
    }
    this.waves = this.waves.filter(w => w.life > 0);
  },
  // a música do chefe: cada pergunta certa (ou rodada vencida) devolve um instrumento
  music() {
    const n = this.answered, want = { perc: 1, pad: n >= 3 ? 1 : 0.35, bass: n >= 1 ? 1 : 0, organ: n >= 2 ? 1 : 0 };
    const T = Music.target; if (Object.keys(want).some(k => Math.abs((T[k] || 0) - want[k]) > 0.01)) Music.set(want);
  },
};

Ents.reg('king', {
  layer: 'enemy',
  init(e) {
    e.hx = e.c * TS + 16; e.hy = e.r * TS + 20; e.cx = e.hx; e.cy = e.hy; e.vy = 0;
    e.persist = true; e.shootable = true; e.state = 'sleep'; e.round = 0; e.hp = KING.hp; e.stateT = 0;
    e.scale = 1; e.big = 0; e.slamT = 3; e.shardT = 2; e.hitT = 0; e.iT = 0; e.hide = null; e.told = false; e.pinged = 0; e.crown = KING.crown; e.crack = 0; e.mx = 0;
    King.ent = e; this.box(e);
  },
  box(e) { const s = e.scale; e.w = 48 * s; e.h = 92 * s; e.x = e.cx - e.w / 2; e.y = e.cy - e.h / 2; },
  body(e) { const s = e.scale; return { x: e.cx - 20 * s, y: e.cy - 44 * s, w: 40 * s, h: 88 * s }; },
  update(e, dt) {
    const K = King, fy = K.floorY(), ox = e.cx, oy = e.cy, low = fy - 46 * e.scale;
    if (e.hitT > 0) e.hitT -= dt; if (e.iT > 0) e.iT -= dt; if (e.pinged > 0) e.pinged -= dt;
    // a placa do atril mostra a pergunta da rodada de agora
    const td = World.doors.throne; if (td && td.round !== e.round) { td.round = e.round; K.live(td.def); }
    if (K.fighting(e) || e.state === 'wake') {
      K.music();
      // a câmera enquadra a Nexy e o Rei (sem perder a Nexy)
      if (e.state !== 'hidden' && Math.abs(e.cx - P.cx) < 30 * TS && !(Cam.focusT > 0.15)) { Cam.focusX = (e.cx + P.cx) / 2; Cam.focusT = 0.12; }
    }
    if (Fort.frozen() && e.state !== 'sleep' && e.state !== 'kneel' && e.state !== 'free') { this.box(e); return; }   // o CLOCK para até o Rei
    let tx = e.cx, ty = e.cy, k = 3;
    e.big = approach(e.big, e.round === 0 && (e.state === 'fight' || e.state === 'wake') ? 1 : 0, dt * 1.2);
    e.scale = 1 + 1.1 * e.big;
    if (e.state === 'sleep') {
      tx = e.hx; ty = e.hy + Math.sin(e.t * 0.8) * 3;
      if (!P.dead && P.cx > (THRONE.c0 + 6) * TS) K.wake(e);
    } else if (e.state === 'wake') {
      e.stateT -= dt; ty = e.hy - 30;
      if (e.stateT <= 0) { e.state = 'fight'; e.slamT = 2.4; e.shardT = 1.6; }
    } else if (e.state === 'fight') {
      e.mx += dt;
      if (e.round === 0) {
        // o gigante da mentira: anda atrás da Nexy; bate no chão (ondas) e joga cacos
        ty = low; k = 4;
        if (Math.abs(P.cx - e.cx) > 3 * TS) e.cx = clamp(approach(e.cx, P.cx, 70 * dt), (THRONE.c0 + 3) * TS, (THRONE.c1 - 3) * TS);
        tx = e.cx;
        e.slamT -= dt; if (e.slamT <= 0) { e.slamT = 3.4; SFX.slam(); Game.shake(5); K.waves.push({ x: e.cx - 40, dir: -1, life: 2.2 }, { x: e.cx + 40, dir: 1, life: 2.2 }); FX.burst(e.cx, fy, 30, 'w', 260, { life: 0.6, g: 500 }); }
        e.shardT -= dt; if (e.shardT <= 0) { e.shardT = 2.8; for (const off of [-40, 0, 40]) K.shard(e.cx, e.cy - 40 * e.scale, P.cx + off, P.cy, 190); SFX.enemyShot(); }
      } else if (e.round === 2) {
        // levou a Echo: flutua no meio e solta anéis de cacos; a coroa (5 cápsulas) gira
        tx = (THRONE.c0 + THRONE.c1) / 2 * TS + Math.sin(e.mx * 0.7) * 8 * TS; ty = fy - 6 * TS + Math.sin(e.mx * 1.3) * 30; k = 2;
        e.shardT -= dt; if (e.shardT <= 0) { e.shardT = 3; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + e.mx; EnemyFire.add(e.cx, e.cy, Math.cos(a) * 170, Math.sin(a) * 170); } SFX.enemyShot(); }
        e.slamT -= dt; if (e.slamT <= 0) { e.slamT = 4.2; K.waves.push({ x: e.cx - 30, dir: -1, life: 2.2 }, { x: e.cx + 30, dir: 1, life: 2.2 }); SFX.slam(); }
      }
    } else if (e.state === 'hidden') {
      // escondido (invisível): atira do esconderijo (um brilho avisa antes)
      const h = KING.hides[e.hide]; tx = h.c * TS + 16; ty = low; k = 30;
      e.shardT -= dt;
      if (e.shardT <= 0.5 && !e.glint) e.glint = true;
      if (e.shardT <= 0) { e.shardT = 2.6; e.glint = false; K.shard(e.cx, e.cy - 30, P.cx, P.cy, 180); SFX.enemyShot(); }
      // chegou no esconderijo: com a resposta do castelo (ou o brilho do pulso), ele aparece; encostar também
      const near = Math.abs(P.cx - e.cx) < 1.8 * TS && Math.abs(P.y + P.h - fy) < 8;
      if (!P.dead && ((near && (e.told || e.pinged > 0)) || overlap(P, this.body(e)))) { e.light = e.told; SFX.impact(); Game.shake(5); FX.burst(e.cx, e.cy, 40, 'm', 260, { life: 0.8, g: 0 }); K.stun(e, KING.stun); }
    } else if (e.state === 'shrink') {
      e.stateT -= dt; ty = low; k = 6;
      if (e.stateT <= 0) K.stun(e, KING.stun);
    } else if (e.state === 'stun') {
      // caído: no chão, a máscara apagada, aberto
      e.stateT -= dt; e.vy = Math.min(e.vy + 1600 * dt, 700); ty = Math.min(fy - 46, e.cy + e.vy * dt); k = 60;
      if (e.cy >= fy - 47 && !e.landed) { e.landed = true; SFX.slam(); Game.shake(4); FX.burst(e.cx, fy, 24, 'w', 220, { life: 0.6, g: 500 }); }
      if (e.stateT <= 0) {
        e.landed = false;
        // levantou sem perder a rodada: a 1ª volta à mentira; a 2ª se esconde de novo (em outro lugar)
        if (e.round === 0) { e.state = 'fight'; e.slamT = 2; e.shardT = 1.2; }
        else this.hideAgain(e);
      }
    } else if (e.state === 'rise') {
      e.stateT -= dt; tx = e.hx; ty = e.hy - 40; k = 3;
      if (e.stateT <= 0) {
        if (e.round === 1) this.hideAgain(e);
        else if (e.round === 2) this.takeEcho(e);
        else { e.state = 'fight'; e.slamT = 2.4; e.shardT = 1.6; }
      }
    } else if (e.state === 'break') {
      e.stateT -= dt; e.crack = Math.min(1, e.crack + dt * 0.8); tx = e.cx; ty = fy - 46; k = 2;
      if (e.stateT <= 0) this.kneel(e);
    } else if (e.state === 'kneel') {
      tx = e.cx; ty = fy - 40; k = 3;
      // ele não tem palavras: a Echo dá o HELLO à Nexy (de novo, se ela morreu ou gastou)
      e.giveT -= dt; if (e.giveT <= 0) { e.giveT = 4; K.giveHello(); }
    } else if (e.state === 'free') {
      // sem máscara e sem coroa: de pé, perto do trono; cumprimenta quando a Nexy chega
      tx = e.cx; ty = fy - 46 + Math.sin(e.t * 1.2) * 2; k = 3; e.greetT -= dt;
      if (e.greetT <= 0 && !P.dead && Math.abs(P.cx - e.cx) < 3 * TS && Game.state === 'play') { e.greetT = 14; K.speak(e, FINALE.free, { voice: 'door' }); }
    }
    const kk = 1 - Math.exp(-dt * k);
    e.cx = lerp(e.cx, tx, kk); e.cy = e.state === 'stun' ? ty : lerp(e.cy, ty, kk);
    this.box(e);
    K.updateWaves(dt);
    // encostar machuca (escondido também, menos quando ele aparece); caído, o pisão em cima vale 2
    const B = this.body(e);
    if (!P.dead && K.fighting(e) && e.state !== 'rise' && e.state !== 'hidden' && overlap(P, B)) {
      if (e.state === 'stun' && P.vy > 0 && P.py + P.h <= B.y + 18) { P.y = B.y - P.h; P.combo++; P.bounce(false); SFX.stomp(P.combo); K.damage(e, 2, 'stomp'); }
      else if (e.round === 2 && P.vy > 0 && P.py + P.h <= B.y + 18) { P.y = B.y - P.h; P.bounce(false); this.crownHit(e); }
      else if (e.state !== 'stun' && e.state !== 'shrink') P.hurt();
      else { const left = P.cx < e.cx; P.x = left ? B.x - P.w : B.x + B.w; P.vx = left ? -150 : 150; }
    }
    // os cacos devolvidos (o espelho) e, na 3ª rodada, as cápsulas da coroa
    for (const b of EnemyFire.list) {
      if (!b.friendly || b.life <= 0 || !overlap({ x: b.x - 5, y: b.y - 5, w: 10, h: 10 }, B)) continue;
      b.life = 0; if (e.round === 2) this.crownHit(e); else K.damage(e, 2, 'mirror');
    }
    e.dx = e.cx - ox; e.dy = e.cy - oy;
  },
  hideAgain(e) {
    const ks = Object.keys(KING.hides).filter(k => k !== e.hide);
    e.hide = King.forceHide || ks[Math.floor(Math.random() * ks.length)]; e.state = 'hidden'; e.told = false; e.pinged = 0; e.shardT = 2.2; e.glint = false;
    SFX.wake(); FX.burst(e.cx, e.cy, 40, 'w', 260, { life: 0.7, g: 0 });
    if (Game.echoBorn && !Echo.hidden) Game.later(0.6, () => Echo.talk(ECHO.lines.kingWhere));
  },
  takeEcho(e) {
    e.state = 'fight'; e.shardT = 2.4; e.slamT = 3.6; e.crown = KING.crown;
    King.caged = true; Echo.hidden = true; Echo.line = null; Echo.lines = []; Hook.reset();
    SFX.roar(); SFX.warDrum(); Game.shake(6); FX.burst(Echo.x, Echo.y, 40, 'm', 260, { life: 0.8, g: 0 });
    Voice.say(ECHO.lines.kingEcho[0].en, 'echo', { cut: true }); UI.msg('ECHO!', 1600);
    Game.later(1.6, () => { if (King.caged) UI.msg(document.body.classList.contains('touch') ? 'ASK HIM: WHO?' : 'ASK HIM · WHO?', 2400); });
  },
  crownHit(e) {
    if (e.round !== 2 || e.crown <= 0 || e.iT > 0) return;
    e.crown--; e.iT = 0.35; SFX.glass(); Game.shake(3); FX.burst(e.cx, e.cy - 70, 20, 'm', 220, { life: 0.6, g: 200 });
    if (e.crown <= 0) King.breakMask(e);
  },
  kneel(e) {
    e.state = 'kneel'; King.caged = false; Echo.hidden = false; Echo.x = e.cx; Echo.y = e.cy - 60; Echo.px = Echo.x; Echo.py = Echo.y;
    Cam.focusX = (e.cx + P.cx) / 2; Cam.focusT = 5;
    SFX.choir(3); Game.shake(3); Music.fight(null); Music.set({ bass: 0, organ: 0, perc: 0, pad: 0.7 });
    Hints.mark('king');
    // a placa do atril vira a última frase: "_ !" (a primeira palavra); a Echo dá o HELLO
    e.round = 3; e.giveT = 2.6; e.caps = e.crown;   // as cápsulas que sobraram (a cena do fim as quebra)
    Game.later(1.2, () => Echo.talk(ECHO.lines.kingEnd.concat(ECHO.lines.kingGive)));
  },
  shot(e, dmg, b) {
    if (!King.fighting(e) || !overlap({ x: b.x - 6, y: b.y - 6, w: 12, h: 12 }, this.body(e))) return false;
    if (e.round === 2) { this.crownHit(e); return true; }   // na 3ª rodada, o tiro quebra uma cápsula da coroa
    if (e.state === 'hidden') return false;
    King.damage(e, dmg, b.fire ? 'fire' : 'shot');
    return true;
  },
  draw(ctx, e, x, y) {
    const t = e.t, s = e.scale, cx = e.cx - (e.x - x), cy = e.cy - (e.y - y);
    const hidden = e.state === 'hidden', alpha = hidden ? (e.pinged > 0 ? 0.35 : e.glint ? 0.18 : 0.04) : 1;
    if (hidden && alpha < 0.05) { if (e.glint) R.draw(R.glow('w', 14), cx, cy - 30, 1, 0.6, true); return; }
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(cx, cy);
    const kneel = e.state === 'kneel' || e.state === 'stun', sk = kneel ? 0.82 : 1;
    if (e.hitT > 0) ctx.translate(Math.sin(t * 70) * 3, 0);
    ctx.scale(s, s * sk); ctx.translate(0, kneel ? 8 : 0);
    // o manto de estática (escuro, com riscas que passam)
    R.draw(R.glow(e.unmask > 0.5 ? 'c' : 'm', 60), 0, -10, 1.4, 0.15 + (e.state === 'fight' ? 0.1 : 0) + 0.2 * (e.unmask || 0), true);
    ctx.beginPath(); ctx.moveTo(-24, 46); ctx.quadraticCurveTo(-30, -6, -12, -30); ctx.lineTo(12, -30); ctx.quadraticCurveTo(30, -6, 24, 46); ctx.closePath();
    const g = ctx.createLinearGradient(0, -30, 0, 46); g.addColorStop(0, '#15111d'); g.addColorStop(1, '#07060b'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = VIOLET(0.55); ctx.lineWidth = 1.2; ctx.stroke();
    ctx.save(); ctx.clip(); for (let i = 0; i < 6; i++) { const yy = ((t * 40 + i * 14) % 80) - 30; ctx.fillStyle = 'rgba(167,139,250,0.08)'; ctx.fillRect(-30, yy, 60, 2); } ctx.restore();
    // as mãos de luz
    for (const sd of [-1, 1]) { const hx = sd * 22 + Math.sin(t * 2 + sd) * 2, hy = 4 + Math.cos(t * 2 + sd) * 3; R.draw(R.glow('c', 10), hx, hy, 1, 0.7, true); ctx.beginPath(); ctx.arc(hx, hy, 3, 0, Math.PI * 2); ctx.fillStyle = '#a5f3fc'; ctx.fill(); }
    // a máscara de espelho, sem boca (racha no fim)
    const um = e.unmask || 0;
    if (um > 0) King.drawFace(ctx, e, um, t);   // o rosto (de luz, um velho que sorri) debaixo da máscara
    if (um < 1) {
    ctx.save(); ctx.globalAlpha *= 1 - um; ctx.translate(0, um * 30);
    ctx.beginPath(); ctx.ellipse(0, -42, 13, 17, 0, 0, Math.PI * 2);
    const mg = ctx.createLinearGradient(-13, -60, 13, -24); mg.addColorStop(0, '#e9e5ff'); mg.addColorStop(0.5, '#8b80b8'); mg.addColorStop(1, '#2b2540');
    ctx.fillStyle = mg; ctx.fill(); ctx.strokeStyle = wa(0.6); ctx.lineWidth = 1; ctx.stroke();
    const eyes = kneel ? 0.25 : 1;
    for (const sd of [-5, 5]) { R.draw(R.glow('m', 8), sd, -46, 1, 0.8 * eyes, true); ctx.beginPath(); ctx.ellipse(sd, -46, 2.6, 1.4, 0, 0, Math.PI * 2); ctx.fillStyle = `rgba(240,171,252,${eyes})`; ctx.fill(); }
    ctx.restore();
    }
    if (e.crack > 0 && um < 1) { ctx.beginPath(); ctx.moveTo(-2, -59); ctx.lineTo(2, -48); ctx.lineTo(-4, -40); ctx.lineTo(3, -27); ctx.moveTo(2, -48); ctx.lineTo(9, -44); ctx.strokeStyle = `rgba(255,255,255,${e.crack})`; ctx.lineWidth = 1.4; ctx.stroke(); R.draw(R.glow('w', 20), 0, -42, 1, e.crack * 0.8, true); }
    // a coroa de cápsulas: as palavras roubadas (na 3ª rodada, as que sobraram giram mais rápido; a Echo presa no meio)
    const n = e.caps != null ? e.caps : e.round === 2 ? e.crown : KING.crown, cols = ['#22d3ee', '#d946ef', '#fbbf24', '#a78bfa', '#34d399'];
    for (let i = 0; i < n; i++) {
      const a = t * (e.round === 2 ? 2.2 : 0.8) + i / n * Math.PI * 2, px = Math.cos(a) * 20, py = -64 + Math.sin(a) * 5;
      capsulePath(ctx, px, py, 11, 6); ctx.fillStyle = cols[i % 5]; ctx.globalAlpha = alpha * (kneel ? 0.4 : 0.95); ctx.fill(); ctx.globalAlpha = alpha;
    }
    if (King.caged && e.round === 2) { R.draw(R.glow('m', 24), 0, -74, 1, 0.9, true); ctx.beginPath(); ctx.arc(0, -74, 5, 0, Math.PI * 2); ctx.fillStyle = '#e879f9'; ctx.fill(); ctx.beginPath(); ctx.arc(0, -74, 9, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(167,139,250,0.8)'; ctx.setLineDash([2, 2]); ctx.stroke(); ctx.setLineDash([]); }
    ctx.restore();
    // o que a máscara diz (a mentira da rodada)
    if (!hidden && (e.state === 'fight' || e.state === 'wake') && e.round < 2) R.draw(R.text(KING.rounds[e.round].lie, '900 14px Orbitron, Inter, sans-serif', '#ffffff', 'rgba(217,70,239,0.95)', 10), cx, cy - 92 * s - 16, 1, 0.8 + 0.2 * Math.sin(t * 4));
    if (e.round === 0 && e.state === 'fight') { /* nada */ }
  },
});

// as ondas do chão do trono (desenhadas por cima do chão)
King.drawWaves = function (ctx, camX, camY) {
  const fy = this.floorY() - camY;
  for (const w of this.waves) {
    const x = w.x - camX, k = Math.min(1, w.life * 2);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    R.draw(R.glow('m', 24), x, fy - 6, 1.2, 0.8 * k, true);
    ctx.beginPath(); ctx.moveTo(x - 14, fy); ctx.quadraticCurveTo(x - 4, fy - 18, x + w.dir * 4, fy - 14); ctx.quadraticCurveTo(x + 8, fy - 6, x + 14, fy);
    ctx.strokeStyle = `rgba(240,171,252,${(0.9 * k).toFixed(3)})`; ctx.lineWidth = 2.4; ctx.stroke(); ctx.restore();
  }
};

/* ---------- enfeites da sala e do trono ---------- */
Castle.drawDecor3 = function (ctx, e, x, y) {
  const o = e.opts, k = o.kind, time = Game.time;
  if (k === 'mirrorwall') {
    // o espelho das lembranças: moldura dourada; ele acende quando responde
    const w = o.w * TS, h = o.h * TS, cx = x + w / 2, lit = Math.min(1, this.mirrorK || 0);
    R.draw(R.glow(lit > 0 ? 'c' : 'm', 64), cx, y + h / 2, 1.5, 0.15 + 0.35 * lit, true);
    ctx.beginPath(); ctx.ellipse(cx, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.fillStyle = '#0b0910'; ctx.fill(); ctx.strokeStyle = AMBER(0.8); ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, y + h / 2, w / 2 - 8, h / 2 - 8, 0, 0, Math.PI * 2);
    const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, 'rgba(200,210,255,0.35)'); g.addColorStop(0.5, 'rgba(60,50,90,0.5)'); g.addColorStop(1, 'rgba(34,211,238,0.25)'); ctx.fillStyle = g; ctx.fill();
    // o reflexo da Nexy (fraco) e, quando acende, YES/NO no vidro
    ctx.save(); ctx.clip(); ctx.beginPath(); ctx.moveTo(x + 10, y + 20); ctx.lineTo(x + 30, y + 10); ctx.lineTo(x + 26, y + 40); ctx.closePath(); ctx.fillStyle = wa(0.12); ctx.fill(); ctx.restore();
    R.draw(R.text('YES · NO', '800 9px Orbitron, Inter, sans-serif', ca(0.5 + 0.5 * lit), null, 0), cx, y + h - 14, 1, 0.8);
    if (this.mirrorK > 0) this.mirrorK = Math.max(0, this.mirrorK - 1 / 60);
  } else if (k === 'bed') {
    const w = o.w * TS;
    ctx.fillStyle = '#140e0b'; for (const px of [x + 2, x + w - 8]) ctx.fillRect(px, y - 30, 6, 126);
    rrect(ctx, x, y + 40, w, 26, 4); ctx.fillStyle = '#2e1f40'; ctx.fill(); ctx.strokeStyle = VIOLET(0.5); ctx.lineWidth = 1.2; ctx.stroke();
    rrect(ctx, x + 6, y + 30, 26, 14, 6); ctx.fillStyle = 'rgba(236,229,214,0.6)'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 4, y - 30); ctx.lineTo(x + w + 4, y - 30); ctx.strokeStyle = AMBER(0.5); ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#140e0b'; ctx.fillRect(x + 4, y + 66, 6, 30); ctx.fillRect(x + w - 10, y + 66, 6, 30);
  } else if (k === 'chest') {
    const w = o.w * TS;
    rrect(ctx, x + 4, y + 10, w - 8, 54, [10, 10, 3, 3]); ctx.fillStyle = '#2a1a10'; ctx.fill(); ctx.strokeStyle = AMBER(0.6); ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = 'rgba(120,110,140,0.45)'; ctx.fillRect(x + 4, y + 26, w - 8, 4); ctx.fillRect(x + w / 2 - 3, y + 10, 6, 54);
    rrect(ctx, x + w / 2 - 6, y + 30, 12, 10, 2); ctx.fillStyle = AMBER(0.8); ctx.fill();
  } else if (k === 'throne') {
    // o trono do Rei: espaldar alto com telas apagadas e as antenas do silêncio
    const w = o.w * TS, h = o.h * TS, cx = x + w / 2, p = 0.5 + 0.5 * Math.sin(time * 1.5);
    R.draw(R.glow('m', 90), cx, y + h * 0.4, 2, 0.15 + 0.1 * p, true);
    ctx.beginPath(); ctx.moveTo(x + 10, y + h); ctx.lineTo(x + 10, y + 40); ctx.lineTo(cx, y - 40); ctx.lineTo(x + w - 10, y + 40); ctx.lineTo(x + w - 10, y + h); ctx.closePath();
    ctx.fillStyle = '#100c16'; ctx.fill(); ctx.strokeStyle = VIOLET(0.6); ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i < 3; i++) { rrect(ctx, cx - 30 + i * 22, y + 30, 16, 60, 3); ctx.fillStyle = `rgba(34,211,238,${(0.06 + 0.05 * Math.sin(time * 3 + i)).toFixed(3)})`; ctx.fill(); ctx.strokeStyle = ca(0.3); ctx.lineWidth = 1; ctx.stroke(); }
    rrect(ctx, x + 18, y + h - 70, w - 36, 22, 4); ctx.fillStyle = '#1b1424'; ctx.fill(); ctx.strokeStyle = AMBER(0.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, y - 40); ctx.lineTo(cx, y - 90); ctx.strokeStyle = 'rgba(200,210,230,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    for (let kk = 0; kk < 3; kk++) { const ph = (time * 0.5 + kk / 3) % 1; ctx.beginPath(); ctx.arc(cx, y - 90, 6 + ph * 90, 0, Math.PI * 2); ctx.strokeStyle = `rgba(34,211,238,${(0.25 * (1 - ph)).toFixed(3)})`; ctx.lineWidth = 1; ctx.stroke(); }
  } else return false;
  return true;
};
