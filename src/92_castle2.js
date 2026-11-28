/* ============================== O CASTELO, PARTE 2: a Galeria dos Retratos e a Biblioteca do Silêncio ==============================
   C · A GALERIA: a porta está trancada. O retrato do guarda sabe onde está a chave, e o lugar é sorteado a cada visita
   (Castle.keySpot: atrás do relógio, embaixo da mesa, em cima da luminária, entre as estátuas). WHERE IS THE KEY? faz o
   retrato responder em voz; o texto só aparece um instante depois (primeiro escutar). Entender a resposta decide para onde
   ir: ↑ LOOK num lugar errado solta um morcego. WHAT IS THE KEY? também é pergunta, mas sobre outra coisa (IT IS A KEY).
   Outro caminho: o pulso da Echo faz o esconderijo brilhar quando ela passa perto (procurar sem perguntar custa morcegos).
   O retrato do Rei jovem (WHO IS HE?) conta o começo da história e guarda a letra C.
   D · A BIBLIOTECA DO SILÊNCIO: correr e cair de alto fazem barulho (anéis de som no chão) e acordam as MARIPOSAS DE
   PAPEL. A frase de pedra THE BOOK IS WHERE vira WHERE IS THE BOOK? em três puxões (WHERE THE BOOK IS ainda não é pergunta:
   a Echo avisa); o livro responde e voa até a Nexy com a letra E. Outro caminho: as argolas sobre o vão. */
Object.assign(Castle, {
  // o retrato do guarda: a resposta é para ESCUTAR (o balão mostra o texto depois da voz)
  portraitAnswer(d) {
    const ans = World.level.keySpots && World.level.keySpots[this.keySpot]; if (!ans) return;
    const p = this.speaker(d); if (d.ent) d.ent.talk = 3.4;
    this.say(p.x, p.y, ans, { col: 'c', listen: true });
    this.told = true;
    if (!this.flags.listen && Game.echoBorn) { this.flags.listen = true; Game.later(0.4, () => Echo.talk(ECHO.lines.listen)); }
  },
  // o retrato do Rei jovem: WHO IS HE? A moldura se abre e guarda a letra C
  kingAnswer(d, r) {
    const e = d.ent, p = this.speaker(d); if (!e) return;
    e.talk = 3.4; this.say(p.x, p.y, r.reply, { col: 'c' });
    if (e.opened) return;
    e.opened = true;
    Game.later(2.6, () => {
      e.frameK = 0.001; SFX.doorOpen(); Game.shake(2);
      Ents.spawn('letter', { index: 3, x: e.x + 16, y: e.y - 120, magnet: true, seek: true });
      if (Game.echoBorn) Game.later(0.9, () => Echo.talk(ECHO.lines.kingPortrait));
    });
  },
  // ↑ LOOK num lugar da galeria (o painel não abre): a chave está aqui? Se não, sai um morcego
  useSpot(d) { const e = d.ent; if (!e || e.type !== 'spot') return false; this.search(e); return true; },
  search(e) {
    if (e.searched || this.hasKey) { SFX.thud(); return; }
    e.searched = true;
    if (e.opts.spot === this.keySpot) return this.giveKey(e.x + 16, e.y - 6);
    e.shake = 0.8; this.batOut(e.x + 16, e.y - 30);
    this.say(e.x + 16, e.y - 44, { en: 'Not here!', pt: 'Não está aqui.' }, { voice: false, col: 'w', dur: 1.6 });
    if (Game.echoBorn) Game.later(0.7, () => Echo.talk(this.told ? ECHO.lines.notHere : ECHO.lines.gallery));
  },
  // do esconderijo errado sai um morcego que já vem mergulhando
  batOut(x, y) {
    const b = Ents.spawn('bat', { x: x - 13, y }); b.hx = b.x; b.hy = y - 2.5 * TS; b.state = 'swoop'; b.ft = 0; b.dir = sign(P.cx - x) || 1; b.base = b.y;
    SFX.bat(); FX.burst(x, y, 16, 'w', 160, { life: 0.5, g: 0 });
  },
  giveKey(x, y) {
    if (this.hasKey || Ents.list.some(k => k.type === 'key' && !k.dead)) return;
    Ents.spawn('key', { x: x - 10, y: y - 10 }); SFX.wordAppear(); FX.burst(x, y, 26, 'w', 220, { life: 0.7, g: 0 });
  },
  // o pulso da Echo: perto do esconderijo, ele brilha (o outro caminho, para quem procura sem perguntar)
  ping() {
    if (!this.active() || this.hasKey || !this.keySpot) return false;
    const e = Ents.list.find(q => (q.type === 'spot' && q.opts.spot === this.keySpot) || (q.type === 'lamp' && this.keySpot === 'lamp'));
    if (!e || Math.hypot(e.x + e.w / 2 - Echo.x, e.y + e.h / 2 - Echo.y) > EchoPulse.R) return false;
    e.ping = 3; Echo.talk(ECHO.lines.found); return true;
  },
  // o barulho na biblioteca: anéis de som no chão; as mariposas que estão perto acordam
  inLibrary(x) { const L = World.level.library; return !!L && x / TS >= L[0] && x / TS < L[1] + 1; },
  noise(x, y, r) {
    (this.rings2 = this.rings2 || []).push({ x, y, r: 6, max: r, life: 1 });
    for (const m of Ents.list) if (m.type === 'moth' && !m.dead && m.state === 'sleep' && Math.hypot(m.x + m.w / 2 - x, m.y + m.h / 2 - y) < r) Ents.types.moth.wake(m);
  },
  update2(dt) {
    // os retratos que falam: a boca acompanha a voz; a moldura do Rei abre
    for (const e of Ents.list) if (e.type === 'pedestal' && e.opts.look === 'portrait') { if (e.talk > 0) e.talk -= dt; if (e.frameK > 0 && e.frameK < 1) e.frameK = Math.min(1, e.frameK + dt * 1.5); }
    // a grade da galeria sobe quando a Nexy chega com a chave
    const g = World.targets.gallerygate;
    if (g && g.state === 'big' && this.hasKey && P.cx > (g.c - 4) * TS && !P.dead) { World.setTarget('gallerygate', 'small'); SFX.doorOpen(); Game.shake(3); UI.msg('THE DOOR IS OPEN', 1800); }
    // a biblioteca: pousar caindo de alto ou correr fazem barulho (andar não)
    if (this.noiseT > 0) this.noiseT -= dt;
    if (this.inLibrary(P.cx) && !P.dead && Game.state === 'play') {
      if (P.onGround && !this.wasGround && this.prevVy > 430) this.noise(P.cx, P.y + P.h, 6 * TS);
      else if (P.onGround && Math.abs(P.vx) > 175 && this.noiseT <= 0) { this.noiseT = 0.35; this.noise(P.cx, P.y + P.h, 4.5 * TS); }
    }
    this.wasGround = P.onGround; this.prevVy = P.onGround ? 0 : P.vy;
    for (const r of this.rings2 || []) { r.r += dt * 280; r.life -= dt * 1.5; }
    this.rings2 = (this.rings2 || []).filter(r => r.life > 0 && r.r < r.max + 20);
  },
  drawNoise(ctx, camX, camY) {
    for (const r of this.rings2 || []) {
      ctx.save(); ctx.translate(r.x - camX, r.y - camY); ctx.scale(1, 0.35);
      ctx.beginPath(); ctx.arc(0, 0, r.r, Math.PI, 0); ctx.strokeStyle = `rgba(240,171,252,${(0.6 * r.life).toFixed(3)})`; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.restore();
    }
  },

  /* ---------- o retrato que fala (pedestal look 'portrait'): o quadro grande na parede, a plaquinha no chão ---------- */
  drawPortrait(ctx, x, y, t, e) {
    const king = e.opts.who === 'king', cx = x + 16, w = 112, h = 140, fx = cx - w / 2, fy = y - 246, talk = Math.min(1, e.talk || 0), d = World.doors[e.opts.door];
    // a plaquinha do chão (onde se pergunta)
    ctx.beginPath(); ctx.moveTo(cx - 3, y + 32); ctx.lineTo(cx - 3, y + 12); ctx.lineTo(cx + 3, y + 12); ctx.lineTo(cx + 3, y + 32); ctx.fillStyle = '#0f0c14'; ctx.fill();
    rrect(ctx, cx - 14, y + 2, 28, 12, 3); ctx.fillStyle = '#1b1610'; ctx.fill(); ctx.strokeStyle = AMBER(0.6); ctx.lineWidth = 1; ctx.stroke();
    R.draw(R.text('?', '900 10px Orbitron, Inter, sans-serif', AMBER(0.95), null, 0), cx, y + 8.5, 1, 1);
    // a moldura dourada (a do Rei se abre e mostra o nicho da letra C)
    const open = e.frameK ? Math.min(1, e.frameK) : 0;
    if (open > 0) { rrect(ctx, fx + 6, fy + 6, w - 12, h - 12, 3); ctx.fillStyle = '#050407'; ctx.fill(); R.draw(Fort.glowA(40), cx, fy + h / 2, 1.2, 0.4, true); }
    ctx.save();
    if (open > 0) { ctx.translate(fx, 0); ctx.scale(1 - 0.85 * open, 1); ctx.translate(-fx, 0); }
    R.draw(R.glow(talk > 0 ? 'c' : 'm', 64), cx, fy + h / 2, 1.6, 0.12 + 0.3 * talk, true);
    rrect(ctx, fx, fy, w, h, 4); ctx.fillStyle = '#0b0910'; ctx.fill(); ctx.strokeStyle = AMBER(0.7); ctx.lineWidth = 4; ctx.stroke();
    rrect(ctx, fx + 9, fy + 9, w - 18, h - 18, 2); ctx.strokeStyle = AMBER(0.25); ctx.lineWidth = 1; ctx.stroke();
    const g = ctx.createLinearGradient(0, fy, 0, fy + h); g.addColorStop(0, king ? 'rgba(120,53,15,0.4)' : 'rgba(30,58,72,0.45)'); g.addColorStop(1, 'rgba(12,8,20,0.7)');
    ctx.fillStyle = g; ctx.fillRect(fx + 10, fy + 10, w - 20, h - 20);
    // o rosto
    const hy = fy + h * 0.42;
    ctx.beginPath(); ctx.moveTo(cx - 40, fy + h - 10); ctx.quadraticCurveTo(cx, fy + h * 0.62, cx + 40, fy + h - 10); ctx.fillStyle = king ? 'rgba(76,29,149,0.85)' : 'rgba(30,41,59,0.9)'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, hy, 20, 25, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(58,46,74,0.98)'; ctx.fill();
    if (king) {
      // a coroa de palavras (as cápsulas acesas: o Rei de ontem ainda tinha a voz)
      for (let i = 0; i < 5; i++) { const a = -Math.PI * (0.18 + i * 0.16); const px = cx + Math.cos(a) * 24, py = hy - 14 + Math.sin(a) * 22; capsulePath(ctx, px, py, 10, 6); ctx.fillStyle = ['#22d3ee', '#d946ef', '#fbbf24', '#a78bfa', '#22d3ee'][i]; ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1; }
    } else {
      // o elmo do guarda
      ctx.beginPath(); ctx.moveTo(cx - 22, hy - 6); ctx.quadraticCurveTo(cx, hy - 40, cx + 22, hy - 6); ctx.closePath(); ctx.fillStyle = 'rgba(100,110,130,0.7)'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx, hy - 34); ctx.lineTo(cx, hy - 44); ctx.strokeStyle = 'rgba(217,70,239,0.7)'; ctx.lineWidth = 3; ctx.stroke();
    }
    const look = clamp((P.cx - cx) / 300, -1, 1) * 2.5;
    for (const s of [-7, 7]) { ctx.beginPath(); ctx.arc(cx + s + look, hy - 3, 2, 0, Math.PI * 2); ctx.fillStyle = talk > 0 ? '#a5f3fc' : ca(0.7); ctx.fill(); }
    if (talk > 0) { const mo = 2 + 5 * Math.abs(Math.sin(t * 13)) * talk; ctx.beginPath(); ctx.ellipse(cx, hy + 11, 7, mo, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(34,211,238,0.6)'; ctx.fill(); }
    else if (king) { ctx.beginPath(); ctx.arc(cx, hy + 7, 7, 0.15 * Math.PI, 0.85 * Math.PI); ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 2; ctx.stroke(); }   // o sorriso de ontem
    else { ctx.beginPath(); ctx.moveTo(cx - 7, hy + 11); ctx.lineTo(cx + 7, hy + 11); ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.lineWidth = 3; ctx.stroke(); }
    R.draw(R.text(king ? 'THE KING · YESTERDAY' : 'THE GUARD', '700 7px Orbitron, Inter, sans-serif', AMBER(0.85), null, 0), cx, fy + h - 4, 1, 0.9);
    ctx.restore();
    // a frase de cima (o que se sabe) e a pergunta com as lacunas, numa placa embaixo do quadro
    if (d) {
      R.draw(R.text(d.def.inscription, '700 12px Orbitron, Inter, sans-serif', '#22d3ee', 'rgba(0,217,249,0.7)', 8), cx, fy - 14, 1, 0.95);
      const ms = Doors.moldSprite(d); rrect(ctx, cx - ms.w / 2 + 4, y - 92, ms.w - 8, 34, 8); ctx.fillStyle = 'rgba(6,4,10,0.85)'; ctx.fill(); ctx.strokeStyle = AMBER(0.35); ctx.lineWidth = 1; ctx.stroke();
      R.draw(ms, cx, y - 75, 1, 1);
    }
  },
  // enfeites da galeria e da biblioteca (o resto fica em drawDecor)
  drawDecor2(ctx, e, x, y) {
    const o = e.opts, k = o.kind, time = Game.time;
    if (k === 'clock') {
      // o relógio de pé (atrás dele, a chave pode estar)
      const cx = x + 16, s = Ents.list.find(q => q.type === 'spot' && q.opts.spot === 'clock'), sh = s && s.shake > 0 ? Math.sin(time * 60) * 2 * s.shake : 0;
      ctx.save(); ctx.translate(sh, 0);
      rrect(ctx, cx - 18, y, 36, 160, [14, 14, 2, 2]); ctx.fillStyle = '#16100c'; ctx.fill(); ctx.strokeStyle = AMBER(0.45); ctx.lineWidth = 1.4; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, y + 24, 13, 0, Math.PI * 2); ctx.fillStyle = '#e7e0d0'; ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1;
      const a = time * 0.5; ctx.beginPath(); ctx.moveTo(cx, y + 24); ctx.lineTo(cx + Math.cos(a) * 10, y + 24 + Math.sin(a) * 10); ctx.moveTo(cx, y + 24); ctx.lineTo(cx + Math.cos(a * 12) * 7, y + 24 + Math.sin(a * 12) * 7); ctx.strokeStyle = '#111'; ctx.lineWidth = 1.4; ctx.stroke();
      rrect(ctx, cx - 9, y + 50, 18, 80, 8); ctx.strokeStyle = AMBER(0.3); ctx.stroke();
      const sw = Math.sin(time * 3) * 0.35; ctx.beginPath(); ctx.moveTo(cx, y + 54); ctx.lineTo(cx + Math.sin(sw) * 30, y + 54 + Math.cos(sw) * 60); ctx.strokeStyle = AMBER(0.6); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + Math.sin(sw) * 30, y + 54 + Math.cos(sw) * 60, 6, 0, Math.PI * 2); ctx.fillStyle = AMBER(0.7); ctx.fill();
      ctx.restore();
    } else if (k === 'table') {
      const w = o.w * TS, s = Ents.list.find(q => q.type === 'spot' && q.opts.spot === 'table'), sh = s && s.shake > 0 ? Math.sin(time * 60) * 2 * s.shake : 0;
      ctx.save(); ctx.translate(sh, 0);
      rrect(ctx, x, y + 8, w, 10, 3); ctx.fillStyle = '#1b130e'; ctx.fill(); ctx.strokeStyle = AMBER(0.45); ctx.lineWidth = 1.2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 2, y + 18); ctx.lineTo(x + w - 2, y + 18); ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.stroke();
      for (const lx of [x + 10, x + w - 16]) { ctx.fillStyle = '#140e0a'; ctx.fillRect(lx, y + 18, 6, 78); }
      // a toalha e a vela em cima
      ctx.beginPath(); ctx.moveTo(x + 4, y + 18); ctx.lineTo(x + 18, y + 40); ctx.lineTo(x + w - 18, y + 40); ctx.lineTo(x + w - 4, y + 18); ctx.fillStyle = 'rgba(76,29,149,0.55)'; ctx.fill();
      ctx.fillStyle = '#e7e0d0'; ctx.fillRect(x + w / 2 - 3, y - 8, 6, 16); Fort.flame(ctx, x + w / 2, y - 8, 0.45, time);
      ctx.restore();
    } else if (k === 'shelf') City.tag(ctx, o.text || '', x + 16, y + 16);
    else return false;
    return true;
  },
});

/* ============================== PEÇAS DA GALERIA E DA BIBLIOTECA ============================== */
// O LUGAR DA CHAVE (o relógio, a mesa, as estátuas): só o ponto de procurar (↑ LOOK); o desenho é do enfeite.
// O pulso da Echo faz o lugar certo brilhar (ping).
Ents.reg('spot', {
  layer: 'back',
  init(e) {
    e.w = 32; e.h = 32; e.x = e.c * TS; e.y = e.r * TS; e.shake = 0; e.ping = 0;
    const id = e.opts.door;
    World.doors[id] = { id, def: World.level.doors.spot, kind: 'pedestal', x: e.x, y: e.y, w: 32, h: 32, open: false, opening: 0, errors: 0, read: true, hint: false, morph: 0, ent: e };
  },
  update(e, dt) { e.shake = Math.max(0, e.shake - dt * 1.4); if (e.ping > 0) e.ping -= dt; },
  draw(ctx, e, x, y) {
    if (e.ping > 0) { const k = Math.min(1, e.ping); R.draw(R.glow('m', 40), x + 16, y + 4, 1.3, 0.6 * k, true); R.draw(R.text('?', '900 16px Orbitron, Inter, sans-serif', '#ffffff', 'rgba(217,70,239,1)', 8), x + 16, y - 6 + Math.sin(e.t * 6) * 3, 1, k); }
    if (e.searched && !(e.opts.spot === Castle.keySpot)) { ctx.beginPath(); ctx.moveTo(x + 8, y + 30); ctx.lineTo(x + 24, y + 30); ctx.strokeStyle = wa(0.2); ctx.stroke(); }
  },
});
// A LUMINÁRIA da galeria: pendurada no teto. O gancho prende nela (dá para balançar) e o que estava em cima cai
Ents.reg('lamp', {
  layer: 'mid',
  init(e) {
    e.w = 60; e.h = 30; e.x = e.c * TS + 16 - 30; e.y = e.r * TS; e.hook = 'ring'; e.ping = 0; e.sw = 0; e.swV = 0;
    let rr = e.r - 1, n = 0; while (rr >= 0 && World.type(e.c, rr) === T.AIR) { rr--; n++; }
    e.chain = (n + 0.5) * TS; e.hookAt = { x: e.x + 30, y: e.y + 2 };
  },
  onHook(e) {
    e.swV += 2.4; SFX.clang();
    // no salão do trono: com o Rei embaixo, o puxão a derruba nele (o outro caminho da 1ª rodada)
    if (e.opts.drop) { if (King.under(e) && !e.falling) { e.falling = true; e.vy = 0; e.hook = null; Game.later(0.05, () => Hook.reset()); SFX.lever(); } return; }
    if (e.shook) return;
    e.shook = true;
    if (Castle.keySpot === 'lamp' && !Castle.hasKey) Castle.giveKey(e.x + 30, e.y - 10);
    else { Castle.batOut(e.x + 30, e.y + 20); Castle.say(e.x + 30, e.y - 20, { en: 'Not here!', pt: 'Não está aqui.' }, { voice: false, col: 'w', dur: 1.6 }); if (Game.echoBorn) Game.later(0.7, () => Echo.talk(Castle.told ? ECHO.lines.notHere : ECHO.lines.gallery)); }
  },
  update(e, dt) {
    e.swV += -e.sw * 9 * dt; e.swV *= 1 - 1.2 * dt; e.sw += e.swV * dt; if (e.ping > 0) e.ping -= dt;
    if (e.falling) {
      if (e.y0 == null) e.y0 = e.y;
      e.vy += 1800 * dt; e.y += e.vy * dt;
      const k = King.ent;
      if (k && overlap(e, Ents.types.king.body(k))) { e.falling = false; e.gone = 9; e.y = -999; King.lampHit(); SFX.glass(); SFX.slam(); Game.shake(6); FX.burst(k.cx, k.cy - 30, 40, 'c', 280, { life: 0.8, g: 500 }); }
      else if (e.y > King.floorY()) { e.falling = false; e.gone = 9; e.y = -999; SFX.glass(); FX.burst(e.x + 30, King.floorY() - 10, 30, 'c', 240, { life: 0.7, g: 500 }); }
    }
    // a luminária volta (uma nova desce da corrente) depois de alguns segundos
    if (e.gone > 0) { e.gone -= dt; if (e.gone <= 0) { e.y = e.y0; e.hook = 'ring'; e.hookAt = { x: e.x + 30, y: e.y + 2 }; e.vy = 0; } }
  },
  draw(ctx, e, x, y) {
    const cx = x + 30, t = e.t;
    ctx.save(); ctx.translate(cx, y); ctx.rotate(e.sw * 0.25);
    ctx.strokeStyle = 'rgba(205,195,220,0.35)'; ctx.lineWidth = 1.4;
    for (let yy = 0; yy < e.chain; yy += 9) { ctx.beginPath(); ctx.ellipse(0, -8 - yy, (yy / 9) % 2 ? 1.5 : 3.4, 4.6, 0, 0, Math.PI * 2); ctx.stroke(); }
    if (e.ping > 0) R.draw(R.glow('m', 48), 0, 8, 1.3, 0.6 * Math.min(1, e.ping), true);
    R.draw(R.glow('c', 56), 0, 16, 1.4, 0.35, true);
    // o aro de ferro com as velas de luz fria
    ctx.beginPath(); ctx.ellipse(0, 18, 28, 7, 0, 0, Math.PI * 2); ctx.strokeStyle = AMBER(0.55); ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-26, 16); ctx.lineTo(0, 0); ctx.lineTo(26, 16); ctx.strokeStyle = AMBER(0.35); ctx.lineWidth = 1.2; ctx.stroke();
    for (const s of [-20, -7, 7, 20]) { ctx.fillStyle = '#e7e0d0'; ctx.fillRect(s - 2, 6, 4, 9); R.draw(R.glow('c', 10), s, 4, 1, 0.8 + 0.2 * Math.sin(t * 9 + s), true); ctx.beginPath(); ctx.ellipse(s, 3, 2, 4, 0, 0, Math.PI * 2); ctx.fillStyle = '#a5f3fc'; ctx.fill(); }
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.strokeStyle = Hook.target === e ? 'rgba(240,171,252,0.95)' : ca(0.75); ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  },
});
// A CHAVE DOURADA: sai do esconderijo girando e voa até a Nexy (a grade da galeria abre quando ela chegar perto)
Ents.reg('key', {
  layer: 'front',
  init(e) { e.w = 20; e.h = 20; e.vy = -300; },
  update(e, dt) {
    if (e.t < 0.7) { e.vy += 700 * dt; e.y += e.vy * dt; return; }
    const dx = P.cx - (e.x + 10), dy = P.cy - (e.y + 10), d = Math.hypot(dx, dy);
    if (d < 18) {
      e.dead = true; Castle.hasKey = true; Hints.mark('key'); SFX.letter(); UI.msg('KEY', 1600); Game.grimoireWord('KEY', 'WHERE IS THE KEY?');
      FX.burst(P.cx, P.cy, 30, 'w', 220, { life: 0.7, g: 0 });
      if (Game.echoBorn) Game.later(0.3, () => Echo.talk(ECHO.lines.keyFound));
      return;
    }
    const v = Math.min(d, (260 + e.t * 200) * dt); e.x += dx / d * v; e.y += dy / d * v;
  },
  draw(ctx, e, x, y) {
    const cx = x + 10, cy = y + 10;
    R.draw(Fort.glowA(30), cx, cy, 1.2, 0.8, true);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(e.t * 6); ctx.scale(Math.cos(e.t * 5), 1);
    ctx.beginPath(); ctx.arc(-6, 0, 5, 0, Math.PI * 2); ctx.moveTo(-1, 0); ctx.lineTo(11, 0); ctx.moveTo(7, 0); ctx.lineTo(7, 4); ctx.moveTo(10, 0); ctx.lineTo(10, 5);
    ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
  },
});
// MARIPOSA DE PAPEL: dorme nas estantes da biblioteca. O barulho (correr, cair de alto) a acorda e ela voa atrás da Nexy
// por alguns segundos; depois volta para a estante. Um pisão rasga o papel (fogo, laser e o tiro da Echo também).
Ents.reg('moth', {
  layer: 'enemy',
  init(e) { e.w = 24; e.h = 18; e.enemy = true; e.kind = 'enemy'; e.creature = 'MOTH'; e.state = 'sleep'; e.res = {}; e.ft = 0; e.cool = 0; },
  wake(e) {
    if (e.state !== 'sleep' || e.cool > 0) return;
    e.state = 'chase'; e.ft = 0; SFX.bat();
    if (!Save.data.met.moth && Game.echoBorn) { Save.data.met.moth = true; Save.write(); Echo.talk(ECHO.lines.moth); }
  },
  update(e, dt) {
    if (e.state === 'dying') return Enemy.dyingUpdate(e, dt);
    if (e.hx == null) { e.hx = e.x; e.hy = e.y; }
    if (e.cool > 0) e.cool -= dt;
    if (e.state === 'sleep') { e.y = e.hy + Math.sin(e.t * 1.4) * 1; return; }
    if (e.state === 'chase') {
      e.ft += dt;
      const dx = P.cx - (e.x + e.w / 2), dy = P.cy - 8 - (e.y + e.h / 2), d = Math.hypot(dx, dy) || 1;
      e.x += dx / d * 92 * dt; e.y += dy / d * 92 * dt + Math.sin(e.ft * 7) * 50 * dt;
      if (e.ft > 6.5 || d > 16 * TS || P.dead) e.state = 'home';
    } else if (e.state === 'home') {
      const hx = e.hx - e.x, hy = e.hy - e.y, d = Math.hypot(hx, hy);
      if (d < 4) { e.x = e.hx; e.y = e.hy; e.state = 'sleep'; e.cool = 1.4; }
      else { const v = Math.min(d, 120 * dt); e.x += hx / d * v; e.y += hy / d * v; }
    }
  },
  draw(ctx, e, x, y) {
    const cx = x + e.w / 2, cy = y + e.h / 2, t = e.t, sleep = e.state === 'sleep';
    if (!sleep) Enemy.rim(cx, cy, e.w);
    ctx.save(); ctx.translate(cx, cy); if (e.state === 'dying') ctx.rotate(e.spinA || 0);
    const f = sleep ? 0.15 : 0.55 + 0.45 * Math.sin(t * 18);
    for (const s of [-1, 1]) {
      ctx.save(); ctx.scale(s, 1);
      // as asas de papel dobrado (com o vinco e linhas de texto apagadas)
      ctx.beginPath(); ctx.moveTo(1, -2); ctx.lineTo(4 + 12 * f, -9 - 2 * f); ctx.lineTo(3 + 13 * f, 2); ctx.closePath(); ctx.fillStyle = 'rgba(236,229,214,0.92)'; ctx.fill(); ctx.strokeStyle = 'rgba(120,100,80,0.6)'; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1, 0); ctx.lineTo(3 + 9 * f, 7); ctx.lineTo(2 + 4 * f, 3); ctx.closePath(); ctx.fillStyle = 'rgba(214,205,186,0.92)'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(4 + i * 2 * f, -5 + i * 2); ctx.lineTo(4 + (8 + i) * f, -5 + i * 2); } ctx.strokeStyle = 'rgba(60,50,40,0.35)'; ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath(); ctx.ellipse(0, 0, 2.4, 6, 0, 0, Math.PI * 2); ctx.fillStyle = '#2a2118'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-1, -5); ctx.quadraticCurveTo(-4, -10, -6, -9); ctx.moveTo(1, -5); ctx.quadraticCurveTo(4, -10, 6, -9); ctx.strokeStyle = 'rgba(60,50,40,0.8)'; ctx.lineWidth = 0.8; ctx.stroke();
    if (!sleep) { R.draw(R.glow('m', 8), 0, -3, 1, 0.6, true); ctx.beginPath(); ctx.arc(-1.3, -3, 0.9, 0, Math.PI * 2); ctx.arc(1.3, -3, 0.9, 0, Math.PI * 2); ctx.fillStyle = '#f0abfc'; ctx.fill(); }
    ctx.restore();
    if (sleep) R.draw(R.text('shh', '600 7px Orbitron, Inter, sans-serif', wa(0.3), null, 0), cx + 12, y - 4 - Math.sin(t * 2) * 2, 1, 0.7);
  },
});

/* ---------- o fundo da biblioteca: estantes até o teto, livros sem palavras e páginas soltas no ar ---------- */
BG.makeCastleLibrary = function () {
  const s = R.make(1024, 600), x = s.x, rnd = mulberry32(19);
  x.fillStyle = '#08060c'; x.fillRect(0, 0, 1024, 600);
  const cols = ['#3b2a4f', '#24414a', '#4a2430', '#4a3b1f', '#2e2440', '#1f3a33'];
  for (let sy = 20; sy < 600; sy += 66) {
    x.fillStyle = '#140f0c'; x.fillRect(0, sy + 52, 1024, 8);
    let px = 6;
    while (px < 1018) {
      const bw = 7 + rnd() * 12, bh = 30 + rnd() * 20, c = cols[Math.floor(rnd() * cols.length)];
      x.fillStyle = c; x.globalAlpha = 0.55 + rnd() * 0.25; x.fillRect(px, sy + 52 - bh, bw, bh); x.globalAlpha = 1;
      if (rnd() < 0.3) { x.fillStyle = 'rgba(251,191,36,0.25)'; x.fillRect(px + 1, sy + 52 - bh + 6, bw - 2, 2); }
      px += bw + (rnd() < 0.12 ? 14 + rnd() * 20 : 1);
    }
  }
  for (let px = 0; px < 1024; px += 256) { x.fillStyle = '#0d0a0e'; x.fillRect(px, 0, 14, 600); x.fillStyle = 'rgba(167,139,250,0.06)'; x.fillRect(px + 12, 0, 2, 600); }
  return s;
};
BG.drawLibrary = function (ctx, camX, camY, time) {
  const L = World.level.library; if (!L) return;
  const x0 = L[0] * TS - camX; if (x0 > CFG.VIEW_W) return;
  if (!this.castleLib) this.castleLib = this.makeCastleLibrary();
  const x1 = (L[1] + 1) * TS - camX; if (x1 < 0) return;
  ctx.save(); ctx.beginPath(); ctx.rect(Math.max(0, x0), 0, Math.min(CFG.VIEW_W, x1) - Math.max(0, x0), CFG.VIEW_H); ctx.clip();
  const lx = -(((camX - L[0] * TS) * 0.45) % 1024) + Math.max(0, x0) * 0, ly = -60 - (camY - 4 * TS) * 0.2;
  for (let k = -1; k < 3; k++) ctx.drawImage(this.castleLib.c, lx + k * 1024, ly, 1024, 600);
  // páginas soltas, descendo devagar e girando
  for (let i = 0; i < 14; i++) {
    const px = ((i * 151.7 - camX * 0.6 + Math.sin(time * 0.3 + i) * 40) % 1100 + 1100) % 1100 - 70, py = ((i * 77.3 + time * 14 - camY * 0.6) % 620 + 620) % 620 - 40;
    ctx.save(); ctx.translate(px, py); ctx.rotate(Math.sin(time * 0.8 + i) * 0.8); ctx.scale(1, 0.5 + 0.5 * Math.abs(Math.sin(time + i)));
    ctx.fillStyle = 'rgba(236,229,214,0.18)'; ctx.fillRect(-6, -8, 12, 16); ctx.restore();
  }
  ctx.restore();
};
