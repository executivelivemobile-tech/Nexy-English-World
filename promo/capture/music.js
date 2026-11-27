// Grava a trilha do próprio jogo (sem efeitos nem vozes) para a música contínua do anúncio.
// uso: node promo/capture/music.js <variante> <calor> <segundos> <saida.wav>
'use strict';
const fs = require('fs');
const { open, audio } = require('./rec');
(async () => {
  const [variant = 'sentinel', heat = '1', secs = '40', out = 'music.wav'] = process.argv.slice(2);
  const R = await open({ level: '1-3', music: true, audioSecs: +secs + 20, w: 960, h: 540 });
  await R.eval(() => { AudioSys.sfx.gain.value = 0; Voice.enabled = false; H.noEnemies(); H.tp(2, 19, 999); });
  await R.ticks(30);
  const t0 = await R.eval(([v, h]) => {
    if (v === 'sentinel') Music.fight('sentinel', +h); else { Music.setVariant(v); }
    Music.rain(false); Music.normal(); Music.boost = 1;
    return { next: Music.next, now: AudioSys.ctx.currentTime, bpm: Music.bpm };
  }, [variant, heat]);
  console.log('início', t0);
  await R.ticks(Math.ceil(+secs * 60) + 30);
  const a0 = t0.next, a1 = t0.next + +secs;
  await audio(R, out, a0, a1);
  fs.writeFileSync(out.replace(/\.wav$/, '.json'), JSON.stringify({ variant, heat: +heat, bpm: t0.bpm, downbeat0: 0 }));
  await R.close();
  console.log('ok', out, t0.bpm, 'BPM');
})();
