// Cenas do anúncio, jogadas de verdade pelo piloto (sem teletransporte durante a gravação).
// uso: node promo/capture/scenes.js <cena> [<cena>...]   → promo/raw/<cena>.mp4 + .wav + .json
'use strict';
const path = require('path');
const { open, record, audio, ROOT } = require('./rec');
const OUT = process.env.RAW || path.join(ROOT, 'promo', 'raw');

const at = (sec, fps = 30) => Math.round(sec * fps);

const MET = `Object.assign(Save.data.met, { fort: true, city: true, palace: true, compass: true, laser: true, wings: true, star: true, drone: true, prologue: true, echo: true })`;
const POS = `(() => { const P = NEXY.P; return { c: +(P.cx / 32).toFixed(2), r: +((P.y + P.h) / 32).toFixed(2), g: P.onGround, st: NEXY.Game.state, sc: NEXY.Game.scene() ? 'scene' : '', dead: P.dead }; })()`;

const SCENES = {
  // O gancho: a pedra diz que a Nexy não pode pular; ela responde I CAN JUMP e salta o fosso.
  fort_hook: {
    level: 'fortress', frames: at(12.5), stage: 3,
    setup: `${MET}; H.tp(6, 27, 999); H.set([]); 0`, settle: 40,
    probe: `(() => ({ ...${POS}, boom: !!Fort.flags.boom, can: Fort.can('jump'), vy: Math.round(NEXY.P.vy) }))()`,
    tl: {
      0: `H.walk(1, { until: () => NEXY.P.cx / 32 > 11.7 }); 0`,
      [at(1.25)]: `Voice.say("YOU CAN'T JUMP.", 'door'); 0`,
      [at(2.3)]: `H.set(['jump']); H.press('jump'); 0`,
      [at(2.6)]: `H.set([]); 0`,
      [at(3.0)]: `H.set(['jump']); H.press('jump'); 0`,
      [at(3.3)]: `H.set([]); 0`,
      [at(3.7)]: `H.walk(1, { until: () => !!NEXY.P.interact }); 0`,
      [at(4.4)]: `H.stop(); H.give('CAN'); NEXY.Game.openPanel(NEXY.P.interact); NEXY.Game.state`,
      [at(5.2)]: `Panel.place(NEXY.Game.bar.indexOf('CAN')); 0`,
      [at(6.0)]: `Panel.confirm(); 0`,
      [at(8.4)]: `H.walk(1, { run: true, until: () => NEXY.P.cx / 32 > 36 }); 0`,
    },
  },

  // 1-3: IT IS UNDER THE SIGN → a caixa voa para baixo da placa e vira o degrau até o prédio alto.
  city_box: {
    level: '1-3', frames: at(11), stage: 2,
    setup: `${MET}; H.noEnemies(); H.tp(8, 19, 999); H.set([]); 0`, settle: 40,
    probe: `(() => ({ ...${POS}, box: NEXY.World.targets.box1.state, fly: !!NEXY.World.targets.box1.fly }))()`,
    tl: {
      0: `H.walk(1, { until: () => !!NEXY.P.interact }); 0`,
      [at(1.0)]: `H.stop(); H.give('UNDER'); NEXY.Game.openPanel(NEXY.P.interact); NEXY.Game.state`,
      [at(1.8)]: `Panel.place(NEXY.Game.bar.indexOf('UNDER')); 0`,
      [at(2.6)]: `Panel.confirm(); 0`,
      [at(5.6)]: `H.walk(1, { until: () => NEXY.P.cx / 32 > 20.6 && NEXY.P.onGround && NEXY.P.y + NEXY.P.h < 18.2 * 32 }); 0`,
      [at(7.2)]: `H.stop(); H.set(['jump']); H.press('jump'); 0`,
      [at(7.7)]: `H.set([]); 0`,
      [at(8.2)]: `H.walk(1, { until: () => NEXY.P.cx / 32 > 30 }); 0`,
    },
  },

  // TO BE PALACE: IT WAS A BRIDGE → a ponte do passado volta e a Nexy atravessa.
  palace_bridge: {
    level: 'palace', frames: at(10), stage: 1,
    setup: `${MET}; H.noEnemies(); H.tp(20, 19, 999); H.set([]); 0`, settle: 40,
    probe: `(() => ({ ...${POS}, br: NEXY.World.targets.bridge1 && NEXY.World.targets.bridge1.state }))()`,
    tl: {
      0: `H.walk(1, { until: () => !!NEXY.P.interact }); 0`,
      [at(1.0)]: `H.stop(); H.give('WAS', 'BRIDGE'); NEXY.Game.openPanel(NEXY.P.interact); NEXY.Game.state`,
      [at(1.7)]: `Panel.place(NEXY.Game.bar.indexOf('WAS')); 0`,
      [at(2.4)]: `Panel.place(NEXY.Game.bar.indexOf('BRIDGE')); 0`,
      [at(3.2)]: `Panel.confirm(); 0`,
      [at(6.6)]: `H.walk(1, { run: true, until: () => NEXY.P.cx / 32 > 42 }); 0`,
    },
  },

  // O Sentinela: acorda, atira; a Nexy volta à cúpula e responde IT IS NEXT TO THE SHIELD: a frase é o golpe final.
  sentinel: {
    level: '1-3', frames: at(18), stage: 2,
    setup: `${MET}; H.tp(332, 15, 999); H.set([]); NEXY.Ents.list = NEXY.Ents.list.filter(e => e.type !== 'drone'); 0`, settle: 40,
    probe: `(() => { const e = Sentinel.ent; return { ...${POS}, s: e && e.state, rd: e && e.round, hp: e && e.hp, ex: e && Math.round(e.cx / 32), ey: e && Math.round(e.cy / 32) }; })()`,
    tl: {
      0: `H.walk(1, { run: true, until: () => NEXY.P.cx / 32 > 344.5 }); 0`,
      [at(1.4)]: `const e = Sentinel.ent; if (e) { e.round = 2; e.hp = 4; } 0`,
      [at(3.8)]: `H.walk(-1, { run: true, until: () => !!NEXY.P.interact }); 0`,
      [at(5.4)]: `H.stop(); H.give('NEXT TO'); NEXY.Game.openPanel(NEXY.P.interact); NEXY.Game.state`,
      [at(6.2)]: `Panel.place(NEXY.Game.bar.indexOf('NEXT TO')); 0`,
      [at(7.0)]: `Panel.confirm(); 0`,
      [at(9.6)]: `H.walk(1, { run: true, until: () => { const e = Sentinel.ent; return !e || e.state === 'dying' || e.state === 'dead'; } }); 0`,
    },
  },

  // 1-1: a primeira palavra. HELLO! na porta 1 e a Echo nasce das letras.
  hello_birth: {
    level: '1-1', frames: at(13), open: { echo: false },
    setup: `Object.assign(Save.data.met, { prologue: true, echo: false }); H.noEnemies(); H.tp(35, 19, 999); H.set([]); 0`, settle: 40,
    probe: `(() => ({ ...${POS}, born: NEXY.Game.echoBorn, b: Birth.active, bt: +Birth.t.toFixed(1) }))()`,
    tl: {
      0: `H.walk(1, { until: () => !!NEXY.P.interact }); 0`,
      [at(1.2)]: `H.stop(); H.give('HELLO'); NEXY.Game.openPanel(NEXY.P.interact); NEXY.Game.state`,
      [at(2.0)]: `Panel.place(NEXY.Game.bar.indexOf('HELLO')); 0`,
      [at(2.8)]: `Panel.confirm(); 0`,
    },
  },

  // O mapa: a ilha flutuante do Mundo 1; a Nexy anda de uma fase para a outra.
  world_map: {
    level: '1-1', frames: at(8),
    setup: `${MET}; ['1-1', '1-2'].forEach(id => { Save.data.cleared[id] = true; Save.data.exits[id] = { normal: true }; }); NEXY.Game.toMap(); 0`, settle: 120,
    probe: `({ st: NEXY.Game.state, x: Math.round(WorldMap.x), y: Math.round(WorldMap.y), rv: WorldMap.reveal.length, at: WorldMap.at })`,
    tl: {
      0: `H.set(['right']); 0`,
    },
  },
};

(async () => {
  const names = process.argv.slice(2);
  for (const name of names) {
    const S = SCENES[name]; if (!S) { console.error('cena desconhecida', name); continue; }
    const t0 = Date.now();
    const small = process.env.SFXONLY || process.env.DRY ? { w: 960, h: 540 } : {};
    const R = await open({ level: S.level, audioSecs: 30 + S.frames / 30, ...(S.open || {}), ...small });
    if (S.stage != null) await R.eval(st => { NexyLook.stage = st; }, S.stage);
    if (S.setup) await R.eval(S.setup);
    await R.ticks(S.settle || 30);
    const dry = !!process.env.DRY, sfxOnly = !!process.env.SFXONLY;
    if (sfxOnly) {
      // só o áudio, sem vozes: os efeitos alinhados com o vídeo; as falas entram na edição, onde o corte pedir
      await R.eval(() => { Voice.enabled = false; });
      const { a0, a1 } = await record(R, name + '.sfx', { frames: S.frames, fps: 30, step: S.tl, outDir: OUT, dry: true, meta: false });
      await audio(R, path.join(OUT, name + '.sfx.wav'), a0, a1);
      await R.close(); console.log(name, 'sfx ok', ((Date.now() - t0) / 1000).toFixed(0) + 's'); continue;
    }
    const { a0, a1 } = await record(R, name, { frames: S.frames, fps: 30, step: S.tl, outDir: OUT, dry, probe: dry ? (S.probe || POS) : null });
    if (dry) { await R.close(); continue; }
    await audio(R, path.join(OUT, name + '.wav'), a0, a1);
    if (R.errors.length) console.log('erros', R.errors.slice(0, 5));
    await R.close();
    console.log(name, 'ok', ((Date.now() - t0) / 1000).toFixed(0) + 's', 'audio', a0.toFixed(2), a1.toFixed(2));
  }
})();
