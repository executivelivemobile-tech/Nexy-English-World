// Grava os efeitos sonoros do jogo, um por arquivo, para a mixagem do anúncio.
// uso: node promo/capture/sfx.js <pasta>
'use strict';
const fs = require('fs');
const path = require('path');
const { open, audio } = require('./rec');
const LIST = ['impact', 'warDrum', 'riser', 'shatter', 'law', 'right', 'place', 'boxFly', 'boxLand', 'zap', 'glass', 'bossHit', 'crush',
  'star', 'powerup', 'goal', 'thunder', 'slam', 'anvil', 'choir', 'heartbeat', 'shimmer', 'dash', 'wordCollect', 'letter', 'iris',
  'oneUp', 'checkpoint', 'sonar', 'rumble', 'roar', 'doorOpen', 'tape', 'wordAppear', 'grow', 'jump', 'stomp', 'laser', 'blast', 'bell'];
const GAP = 4;
(async () => {
  const dir = process.argv[2] || 'sfx'; fs.mkdirSync(dir, { recursive: true });
  const R = await open({ level: '1-1', audioSecs: LIST.length * GAP + 20, w: 960, h: 540 });
  await R.eval(() => { AudioSys.music.gain.value = 0; Voice.enabled = false; H.noEnemies(); });
  const start = await R.eval(() => AudioSys.ctx.currentTime + 0.5);
  const at = [];
  for (let i = 0; i < LIST.length; i++) {
    const t = start + i * GAP;
    const now = await R.eval(() => AudioSys.ctx.currentTime);
    await R.ticks(Math.max(1, Math.round((t - now) * 60)));
    const ok = await R.eval(n => { if (!SFX[n]) return false; try { SFX[n](1); } catch (e) { return String(e); } return AudioSys.ctx.currentTime; }, LIST[i]);
    at.push([LIST[i], ok]);
  }
  await R.ticks(GAP * 60);
  const a0 = start - 0.5, a1 = start + LIST.length * GAP;
  await audio(R, path.join(dir, 'all.wav'), a0, a1);
  fs.writeFileSync(path.join(dir, 'all.json'), JSON.stringify({ a0, gap: GAP, at }));
  await R.close();
  console.log('ok', at.filter(x => typeof x[1] !== 'number').map(x => x[0]));
})();
