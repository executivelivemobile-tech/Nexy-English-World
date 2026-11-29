#!/usr/bin/env node
/* Lista TODAS as falas do jogo, por quem fala, a partir dos dados de src/ (sem abrir o navegador).
 *   node tools/voice/lines.js            → escreve tools/voice/lines.json e mostra o resumo
 * Cada fala: { who, text, prompt }. `text` é o que o jogo passa para Voice.say (a chave de busca do áudio);
 * `prompt` é o que vai para a ElevenLabs (às vezes com uma etiqueta de entrega, como [warmly]).
 * Quem fala: echo (a companheira), story (o narrador do Baú) e door (portas, altares e o grito da cena épica).
 * Ao criar fala nova no jogo, rode de novo e gere só as que faltam (tools/voice/README.md). */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');

// mesma normalização do jogo (VoiceClips.key em 20_audio.js)
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9']+/g, ' ').trim();

function loadData() {
  const src = ['src/10_data.js', 'src/12_level_1-2.js', 'src/14_level_palace.js', 'src/16_level_1-3.js', 'src/18_level_fort.js', 'src/19_level_castle.js']
    .map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n')
    .replace(/<\/?script>/g, '').replace(/\/\*MAP:[^*]*\*\//g, '""');
  const store = {};
  const ctx = { document: { getElementById: () => null }, localStorage: { getItem: () => null, setItem() {} }, window: {}, console };
  vm.createContext(ctx);
  vm.runInContext(src + '\n;this.__ = { WORDS, CREATURES, ECHO, MASTER_WORDS, LEVELS, PROLOGUE, ENGINE, PALACE, CITY, POWERS, SENTINEL, FORT, CASTLE, KING, FINALE };', ctx);
  return ctx.__;
}

// como dizer (etiquetas da ElevenLabs) as falas que não são neutras: sussurro na biblioteca, susto, a voz baixa do Rei
const DELIVERY = Object.fromEntries(Object.entries({
  echo: { 'Shh... walk slowly.': '[whispers]', 'A paper moth! It can hear you!': '[whispers]', 'Nexy! Help!': '[scared]', 'The Silent King!': '[scared]',
    'A mimic! Look out!': '[shouting]', 'The wind! Hold on!': '[shouting]', 'He has no words...': '[softly]', 'Give him a word. The first word!': '[softly]',
    'That voice! The doors!': '[gasps]', 'You have a flame now!': '[excited]', 'Rise, Nexy!': '[excited]', 'The road home is open!': '[excited]',
    'Hello, world!': '[excited]', 'He could sing!': '[excited]', 'There he is!': '[excited]', 'He is small! Now!': '[excited]', 'A bridge of words!': '[excited]',
    'Look! A question mark!': '[excited]', 'A key! The door!': '[excited]', 'Four doors... which one is true?': '[curious]', 'Happy? And today?': '[curious]',
    'He says he is big. Is he?': '[curious]', 'Listen! Where is it?': '[curious]', 'Close!': '[excited]', 'The first word! My word!': '[warmly]' },
  story: { 'One day, a cruel word hurt him. He was afraid.': '[softly]', 'His voice was sad. It ran away and lived in the doors.': '[softly]',
    'Today, the King is not afraid. He can say hello.': '[warmly]' },
  door: { 'Hello... world.': '[softly] [slowly]', 'Nexy. I was the door.': '[softly]', 'Yesterday, I was afraid. Today, I am not afraid.': '[warmly]',
    'Hello, friend.': '[warmly]', 'I... I am...': '[softly]', 'No... I am not.': '[softly]' },
}).flatMap(([who, m]) => Object.entries(m).map(([t, tag]) => [who + ':' + norm(t), tag])));

function build() {
  const { WORDS, CREATURES, ECHO, MASTER_WORDS, LEVELS, PROLOGUE, ENGINE, PALACE, CITY, POWERS, SENTINEL, FORT, CASTLE, KING, FINALE } = loadData();
  const out = [], seen = new Set();
  const add = (who, text, prompt) => {
    if (!text || !/[A-Za-z]/.test(text)) return;
    if (!prompt && DELIVERY[who + ':' + norm(text)]) prompt = DELIVERY[who + ':' + norm(text)] + ' ' + text;
    const k = who + ':' + norm(text);
    if (seen.has(k)) return;
    seen.add(k); out.push({ who, text: String(text), prompt: prompt || String(text) });
  };
  // Sentence.speakable / speakInscription / fill (iguais aos de 70_game.js)
  const speakable = tokens => {
    let o = '';
    tokens.forEach((t, i) => {
      if (/^[.,!?]$/.test(t)) { o += t; return; }
      let w = WORDS[t] ? WORDS[t].say : t.toLowerCase();
      if (t === 'I') w = 'I';
      if (i === 0) w = w.charAt(0).toUpperCase() + w.slice(1);
      o += (o ? ' ' : '') + w;
    });
    return o;
  };
  const inscription = s => { const l = s.toLowerCase().replace(/\bi\b/g, 'I'); return l.charAt(0).toUpperCase() + l.slice(1); };
  const fill = (mold, words) => { let i = 0; return mold.map(t => t === '_' ? (words[i++] || '___') : t); };
  const word = w => (WORDS[w] ? WORDS[w].say : w);
  // as palavras que a barra pode ter nesta fase: blocos, poços de palavras, palavras extras (o HELLO do fim do castelo)
  const levelWords = (L, extra = true) => {
    const s = new Set(extra ? L.extraWords || [] : []);
    for (const k in L.blocks || {}) { const c = L.blocks[k].content || {}; if (c.word) s.add(c.word); for (const w of c.reserve || []) s.add(w); }
    return s;
  };
  // uma palavra sozinha vira frase curta para a voz não engolir ("big." em vez de "big")
  const alone = s => s.replace(/[.!?]*$/, '') + '.';

  /* ---------------- ECHO: a companheira ---------------- */
  for (const k in ECHO.lines) for (const l of ECHO.lines[k]) add('echo', l.en);
  add('echo', 'Hello! I am Echo. I am your friend.');     // ASSIST → voz do Echo
  add('echo', 'Hello', '[softly] Hello...');                // os ecos do nascimento
  add('echo', ECHO.say, alone(ECHO.say));
  for (const k in WORDS) add('echo', WORDS[k].say, alone(WORDS[k].say));
  for (const k in CREATURES) add('echo', CREATURES[k].say, alone(CREATURES[k].say));
  for (const k in MASTER_WORDS) {
    add('echo', MASTER_WORDS[k].say, alone(MASTER_WORDS[k].say));
    add('echo', MASTER_WORDS[k].say + '!', '[excited] ' + MASTER_WORDS[k].say + '!');
    for (const ch of k) add('echo', ch, ch + '.');        // as letras soltas (H, E, L, O...)
  }
  add('echo', 'New path!', '[excited] New path!');
  add('echo', 'Now you. Say it.', '[warmly] Now you. Say it.');
  add('echo', 'Are you?', '[curious] Are you?');

  /* ---------------- prólogo: A Lei das Palavras (o narrador; IT IS BIG/SMALL saem na voz das portas) ---------------- */
  for (const k of ['magic', 'floor', 'truth', 'turn', 'rule']) add('story', PROLOGUE[k].en);

  /* ---------------- o segredo da 1-1: a TO BE ENGINE (o narrador lê a tabela e as frases da escalada) ---------------- */
  add('story', ENGINE.intro.en);
  for (const r of ENGINE.table) add('story', (r.p === 'I' ? 'I' : r.p.charAt(0) + r.p.slice(1).toLowerCase()) + ' ' + r.v.toLowerCase() + '.');
  for (const r of ENGINE.climb) add('story', r.say);

  /* ---------------- TO BE PALACE: a lembrança, a tabela e a cena do interruptor (narrador); a Echo comemora ---------------- */
  for (const l of PALACE.intro) add('story', l.en);
  add('story', PALACE.tableLine.en);
  for (const l of PALACE.switch) add('story', l.en);
  add('echo', PALACE.cheer.en, '[excited] ' + PALACE.cheer.en);
  /* ---------------- 1-3 · a cidade: a chegada, o mapa (leitura e respostas), a cena da bússola ---------------- */
  for (const l of CITY.intro) add('story', l.en);
  add('story', CITY.tableLine.en, '[warmly] On... Under... In... Behind.');
  add('story', CITY.map.intro.en);
  for (const l of CITY.map.lines) add('story', l.en);
  for (const r of CITY.map.climb) add('echo', r.options[r.answer]);
  for (const l of CITY.scene) add('story', l.en);
  /* ---------------- 1-3, a segunda metade: o nome dos poderes, o "olhe de novo" do terminal, a queda do Sentinela ---------------- */
  for (const k in POWERS) add('echo', POWERS[k].say, '[excited] ' + POWERS[k].say);
  for (const k in SENTINEL.tips) add('echo', SENTINEL.tips[k].en);
  for (const l of SENTINEL.scene) add('story', l.en);
  // a porta repete palavra por palavra as frases que não foram gravadas: as partes de IN FRONT OF e NEXT TO
  for (const w of ['front', 'of', 'next', 'to']) add('door', w, w + '.');
  /* ---------------- O FORTE: a chegada, as leis do Guardião (a voz das portas lê; a Echo explica o erro), a cena, o selo ---------------- */
  for (const l of FORT.intro) add('story', l.en);
  add('story', FORT.tableLine.en, '[warmly] I can... You can... She can... They can.');
  add('door', FORT.neg.en);
  for (const r of FORT.warden.rounds) {
    add('door', inscription(r.text));
    add('door', speakable(fill(r.mold, [r.answer])));
    for (const k in r.tips) { add('echo', r.tips[k].en); if (k !== '*') add('door', speakable(fill(r.mold, [k]))); }
    for (const t of r.mold) if (t !== '_' && /[A-Z]/.test(t)) add('door', word(t), alone(WORDS[t] ? word(t) : t.toLowerCase()));
  }
  for (const l of FORT.warden.scene) add('story', l.en);
  add('story', FORT.seal.intro.en);
  for (const l of FORT.seal.lines) add('story', l.en);
  for (const r of FORT.seal.climb) add('echo', r.q.includes('___') ? r.q.replace('___', r.options[r.answer]) : r.options[r.answer]);
  /* ---------------- O CASTELO: a chegada (narrador), a 4ª Lei (a voz das portas), o que o castelo responde (a voz das portas) ---------------- */
  for (const l of CASTLE.intro) add('story', l.en);
  add('story', CASTLE.tableLine.en);
  add('echo', CASTLE.contrast.en, '[curious] Is it? Are you? Can I?');
  add('door', CASTLE.law.en.charAt(0) + CASTLE.law.en.slice(1).toLowerCase() + '.', '[slowly] A question needs an answer.');
  add('echo', CASTLE.hookLine.en);
  add('door', CASTLE.row1.reply.en); add('door', speakable(CASTLE.row1.answer.concat('?')));
  for (const l of ['Yes, I am.', 'No, I am not!']) add('door', l);
  add('door', CASTLE.row2.reply.en); add('door', speakable(CASTLE.row2.answer.concat('?')));
  for (const k in CASTLE.row2.tips || {}) add('echo', CASTLE.row2.tips[k].en);
  for (const k in LEVELS.castle.keySpots) add('door', LEVELS.castle.keySpots[k].en);
  // a sala das lembranças (o espelho) e o Rei (o castelo responde por ele; a Echo explica)
  for (const k of ['yes', 'no', 'song']) add('door', CASTLE.memory[k].en);
  for (const r of KING.rounds) { add('door', inscription(r.lie)); if (r.reply) add('door', r.reply.en); for (const k in r.tips || {}) add('echo', r.tips[k].en); }
  for (const k in KING.hides) add('door', KING.hides[k].en);
  // o fim do Mundo 1: o Rei fala com a voz das portas (as falas usam palavras que ela já gravou, menos "world")
  add('door', inscription(FINALE.give.lie)); for (const k in FINALE.give.tips) add('echo', FINALE.give.tips[k].en);
  for (const l of FINALE.scene) add('door', l.en); add('door', FINALE.free.en);
  for (const l of FINALE.story.lines) add('story', l.en);
  add('story', FINALE.story.intro.en);
  for (const r of FINALE.quiz) { add('story', r.q); add('echo', r.options[r.answer]); }
  for (const k in FINALE.review) for (const r of FINALE.review[k]) add('echo', r.q.includes('___') ? r.q.replace('___', r.options[r.answer]) : r.options[r.answer]);
  for (const r of FINALE.climb) add('echo', r.q.includes('___') ? r.q.replace('___', r.options[r.answer]) : r.options[r.answer]);
  add('echo', 'Hello, world!');
  add('door', 'Who are you?'); add('door', 'Are you big?'); add('door', 'Where are you?');
  // Grimório → PODERES: o botão de ouvir
  for (const p of ['Echo pulse', 'Echo shot', 'Voice mode', 'Heart of words', 'To be ring', 'Warp card', 'Gold card', 'Compass of words', 'Seal of the law', 'Question hook', 'Key', 'Phoenix flame']) add('echo', p, alone(p));

  /* ---------------- portas, altares, baú ---------------- */
  for (const id in LEVELS) {
    const L = LEVELS[id];
    for (const did in (L.doors || {})) {
      const def = L.doors[did];
      if (def.inscription) add('door', inscription(def.inscription));
      if (def.story) {
        const S = def.story;
        // narrador: leitura, perguntas, as provas no texto, as palavras novas
        for (const p of S.pages) add('story', p.en);
        if (S.climb) { add('story', S.climb.page.en); for (const r of S.climb.rungs) { add('story', r.q); for (const o of r.options) add('echo', o); } }
        for (const q of S.questions) { add('story', q.q); add('story', q.ev[1]); for (const o of q.options) add('echo', o); }
        for (const w of S.words) add('story', w.w, alone(word(w.w)));
        // clicar numa palavra do texto: o Echo diz a palavra
        const texts = S.pages.map(p => p.en).concat(S.climb ? [S.climb.page.en] : []);
        for (const t of texts) for (const tok of t.split(' ')) { const w = tok.replace(/[^A-Za-z']/g, ''); if (w) add('echo', w, alone(w)); }
        if (S.final) for (const w of S.final.options) add('echo', 'I am ' + word(w) + '.');
        // o grito da cena épica cresce com o poder
        for (const c of S.cries || []) add('door', c, '[shouting] ' + inscription(c).replace(/\bi\b/g, 'I'));
        continue;
      }
      if (def.nudge) for (const n of def.nudge) for (const l of n.lines) add('echo', l.en);   // dicas da Echo no altar
      if (def.nudgeMissing) add('echo', def.nudgeMissing.en);
      for (const r of def.enact || []) if (r.result.tip) add('echo', r.result.tip.en);   // retorno da Echo no erro (palácio)
      for (const r of (def.accept || []).concat(def.enact || [])) if (r.result.reply) add('door', r.result.reply.en);   // o que o castelo responde
      if (!def.mold) continue;
      // as frases que o jogador monta: as certas, as encenações e os erros de concordância mais prováveis
      const slots = def.mold.filter(t => t === '_').length;
      const cand = Array.from({ length: slots }, () => new Set());
      const rules = (def.accept || []).concat(def.enact || []);
      for (const r of rules) r.words.forEach((w, i) => { if (w !== '*') cand[i].add(w); });
      // erros de concordância (e de tempo, nas fases com WAS/WERE) mais prováveis
      const verbs = ['AM', 'IS', 'ARE'], past = ['AM', 'IS', 'ARE', 'WAS', 'WERE'];
      cand.forEach(s => { const all = [...s]; if (all.some(w => w === 'WAS' || w === 'WERE')) past.forEach(v => s.add(v)); else if (all.some(w => verbs.includes(w))) verbs.forEach(v => s.add(v)); });
      // posições só com '*' (YES, *): as palavras que as regras certas usam ali
      cand.forEach((s, i) => { if (!s.size) for (const r of def.accept || []) if (r.words[i]) s.add(r.words[i]); });
      // só o que o jogador consegue montar: palavras que a fase dá (blocos, poços, as do fim) e sem a mesma palavra duas vezes
      const got = levelWords(L);
      cand.forEach(s => { for (const w of [...s]) if (got.size && !got.has(w)) s.delete(w); });
      const combos = cand.reduce((acc, s) => acc.flatMap(a => [...s].map(w => a.concat(w))), [[]]).filter(c => new Set(c).size === c.length);
      // frases longas (o interruptor do palácio, 2 frases numa só): só as regras escritas; o resto a porta repete palavra por palavra
      if (combos.length <= 60 && def.mold.length <= 6) for (const c of combos) add('door', speakable(fill(def.mold, c)));
      else for (const r of def.enact || []) if (!r.words.includes('*')) add('door', speakable(fill(def.mold, r.words)));
      for (const r of rules) if (r.say) add('door', r.say);
      for (const a of def.accept || []) add('door', speakable(fill(def.mold, a.words)));
      // palavras soltas da porta (para frases que não estão na lista: a porta repete palavra por palavra)
      for (const t of def.mold) if (t !== '_' && /[A-Z]/.test(t)) add('door', word(t), alone(WORDS[t] ? word(t) : t.toLowerCase()));
    }
    // o que a Echo diz ao ver o passado com o pulso (palácio) e ao achar ou ver chegar a caixa (1-3)
    for (const tid in L.targets || {}) {
      const T = L.targets[tid]; if (T.past) add('echo', T.past.en);
      for (const k in T.spots || {}) { const sp = T.spots[k]; if (sp.say) add('echo', sp.say.en); if (sp.find) add('echo', sp.find.en); }
    }
    // narrador antes do Echo nascer (só na 1-1): as palavras que dá para pegar lá
    if (id === '1-1') for (const w of levelWords(L)) if (WORDS[w]) add('story', WORDS[w].say, alone(WORDS[w].say));
  }
  // portas: as palavras soltas que podem entrar numa frase montada (a porta repete palavra por palavra)
  const inBars = new Set(['HELLO']); for (const id in LEVELS) for (const w of levelWords(LEVELS[id], false)) inBars.add(w);
  for (const k in WORDS) if (inBars.has(k)) add('door', WORDS[k].say, alone(WORDS[k].say));
  return out;
}

if (require.main === module) {
  const lines = build();
  fs.writeFileSync(path.join(__dirname, 'lines.json'), JSON.stringify(lines, null, 1) + '\n');
  const by = {};
  for (const l of lines) { by[l.who] = by[l.who] || { n: 0, chars: 0 }; by[l.who].n++; by[l.who].chars += l.prompt.length; }
  console.log('falas:', lines.length, by);
}
module.exports = { build, norm };
