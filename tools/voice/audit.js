#!/usr/bin/env node
/* Confere se cada fala toca com a voz certa.
 *   VOICE_AUDIT=/tmp/v.json node tests/run.js Castelo   → grava as falas que o jogo pediu nos testes
 *   node tools/voice/audit.js [/tmp/v.json] [fase]       → o relatório (sem o arquivo: só a lista estática de lines.js)
 * Para cada (quem, texto), faz o mesmo que VoiceClips.plan (20_audio.js):
 *   ok      = a fala gravada, na voz certa
 *   words   = a porta repete palavra por palavra (todas as palavras gravadas na voz das portas)
 *   OUTRA   = só existe gravada na voz de OUTRO personagem: o jogo toca essa (voz errada!)
 *   device  = não existe gravação: sai na voz do aparelho
 * E mostra as falas do jogo que lines.js não lista (nunca seriam gravadas). */
'use strict';
const fs = require('fs'), path = require('path');
const { build, norm } = require('./lines');
const clips = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'voice', 'manifest.json'), 'utf8')).clips;
const key = (who, t) => who + ':' + norm(t);

function plan(who, text) {
  if (clips[key(who, text)]) return { kind: 'ok' };
  if (who === 'door') {
    const ws = text.split(/\s+/).filter(w => norm(w));
    if (ws.length && ws.every(w => clips[key('door', w)])) return { kind: 'words' };
  }
  for (const o of ['echo', 'story', 'door']) if (o !== who && clips[key(o, text)]) return { kind: 'OUTRA', voice: o };
  return { kind: 'device' };
}

const [logFile, level] = process.argv.slice(2);
const listed = new Map(build().map(l => [key(l.who, l.text), l]));
let said = [];
if (logFile) {
  const seen = new Set();
  for (const [who, text, lvl] of JSON.parse(fs.readFileSync(logFile, 'utf8'))) {
    if (level && lvl !== level) continue;
    const k = key(who, text); if (!norm(text) || seen.has(k)) continue;
    seen.add(k); said.push({ who, text });
  }
} else said = [...listed.values()].map(l => ({ who: l.who, text: l.text }));

const groups = { OUTRA: [], device: [], words: [], ok: [] };
for (const s of said) { const p = plan(s.who, s.text); groups[p.kind].push(Object.assign({}, s, p, { listed: listed.has(key(s.who, s.text)) })); }
const show = (title, arr, f) => { if (!arr.length) return; console.log(`\n${title} (${arr.length})`); for (const x of arr) console.log('  ' + f(x)); };
console.log(`${said.length} falas${logFile ? ' tocadas nos testes' : ' na lista'}${level ? ' (' + level + ')' : ''}: ok ${groups.ok.length} · palavra por palavra ${groups.words.length} · OUTRA VOZ ${groups.OUTRA.length} · aparelho ${groups.device.length}`);
show('VOZ ERRADA: só existe gravada com outro personagem', groups.OUTRA, x => `${x.who.padEnd(5)} "${x.text}"  → toca a gravação de ${x.voice}${x.listed ? '' : '  [fora da lista de gravação]'}`);
show('VOZ DO APARELHO: sem gravação', groups.device, x => `${x.who.padEnd(5)} "${x.text}"${x.listed ? '' : '  [fora da lista de gravação]'}`);
if (logFile) show('PALAVRA POR PALAVRA (voz das portas)', groups.words, x => `door  "${x.text}"`);
