/* ============================== O CASTELO DO REI DO SILÊNCIO · ASK! (o fim do Mundo 1, depois do Forte) ==============================
   No alto da montanha, acima da cidade, na tempestade. Palavra-mestra: VOICE (o que o Rei perdeu).
   Mecânica nova: a 4ª LEI DAS PALAVRAS (toda pergunta pede uma resposta). Em todo o Mundo 1 o mundo perguntou e a Nexy
   respondeu; aqui ela pergunta, e o que responde é obrigado a dizer a verdade. Item novo: o GANCHO DA PERGUNTA (a Echo
   vira um "?": argolas para balançar, palavras de pedra para puxar). Desafio crescente, na ordem natural em que se
   aprende a perguntar: CAN I...? (2 lacunas, a ordem) → IS IT...? (o verbo pula para a frente, de verdade, com o gancho)
   → ARE YOU A DOOR? (3 lacunas, o verbo certo para YOU e a porta que mente).

   ───────────── LEGENDA DESTA FASE (além da legenda global) ─────────────
     1 2 3     letras V O I (C e E vêm nas próximas seções)
     blocos: a CAN · b I · c IS · d ARE · e YOU · f DOOR
     !         o ATRIL do portão (pergunte: CAN I COME IN?)        D  a PONTE LEVADIÇA (desce quando o portão responde)
     0         argola de ferro (o gancho prende; ↑ ↓ na corda)    w  a escada de palavras do pátio (CASTLE.row1)
     6 7 8 9   as quatro portas do salão (uma é de verdade; as outras são MÍMICOS)
     v         morcego          l  vida
   As portas usam o mesmo painel (doors.hall); a de verdade é sorteada a cada visita (Castle.realDoor). */
LEVELS.castle = {
  id: 'castle', world: 1, tag: 'WORLD 1 · CASTLE', name: 'ASK!', masterWord: 'VOICE', music: 'castle', bg: 'castle', barMax: 12, seal: true, hook: true,
  // 170 colunas × 36 linhas (por enquanto: a ponte, o pátio, o salão das portas e o corredor). O chão de fora fica na linha 30; o de dentro, na 24.
  map: [
/*MAP:castle*/
  ],
  inside: [[76, 169]],                 // colunas com o fundo de dentro do castelo (o resto é a montanha na tempestade)
  wind: { c0: 0, c1: 37 },             // as rajadas de vento (empurram para trás) na ponte levadiça
  extraWords: ['NOBODY'],              // escrita na placa do portão
  extraCreatures: ['MIMIC'],           // sai de uma porta que mentia
  blocks: {
    'a': { block: 'question', content: { word: 'CAN' } },
    'b': { block: 'question', content: { word: 'I' } },
    'c': { block: 'question', content: { word: 'IS' } },
    'd': { block: 'question', content: { word: 'ARE' } },
    'e': { block: 'question', content: { word: 'YOU' } },
    'f': { block: 'question', content: { word: 'DOOR' } },
  },
  entities: {
    '1': { entity: 'letter', index: 0 }, '2': { entity: 'letter', index: 1 }, '3': { entity: 'letter', index: 2 },
    '!': { entity: 'pedestal', door: 'gate', look: 'ask' },
    '0': { entity: 'ring' },
    'D': { entity: 'drawbridge', len: 17 },
    'w': { entity: 'wordrow', row: 'row1', slot: 3, rise: 1, ring: [60, 20] },
    '6': { entity: 'castledoor', door: 'hall1', i: 0 }, '7': { entity: 'castledoor', door: 'hall2', i: 1 },
    '8': { entity: 'castledoor', door: 'hall3', i: 2 }, '9': { entity: 'castledoor', door: 'hall4', i: 3 },
    'v': { entity: 'bat', respawn: 'offscreen' },
    'l': { entity: 'life' },
  },
  // a porta de verdade leva ao corredor
  warp: { c: 131, r: 23 },
  hints: [
    { c: 8, r: 21, en: 'ASK!', pt: 'aperte ↑ no atril e pergunte ao portão se pode entrar', until: 'gate' },
    { c: 16, r: 27, en: 'E · HOOK', pt: 'outro caminho: as argolas (E prende o gancho; ↑ ↓ na corda; pule para soltar)', until: 'gate' },
    { c: 44, r: 24, en: 'PULL THE VERB', pt: 'embaixo de uma pedra, aperte E: ela troca de lugar com a da esquerda', until: 'row1' },
    { c: 90, r: 17, en: 'ASK EACH DOOR', pt: '↑ numa porta: a pergunta a obriga a dizer a verdade', until: 'hallopen' },
  ],
  doors: {
    // o portão: a placa diz NOBODY CAN COME IN (a lei do Rei); a pergunta certa obriga o portão a dizer a verdade
    gate: {
      kind: 'pedestal', look: 'ask', title: 'ASK THE GATE', inscription: 'NOBODY CAN COME IN.', mold: ['_', '_', 'COME IN', '?'], consume: false, reusable: true,
      accept: [{ words: ['CAN', 'I'], result: { type: 'ask', target: 'gate', reply: { en: 'Yes, you can.', pt: 'Sim, pode. (O portão não pode mentir: a ponte desce.)' } } }],
      enact: [
        { words: ['I', 'CAN'], result: { type: 'silent', target: 'gate', tip: { en: 'That is not a question!', pt: 'Em português se pergunta só com o tom ("Eu posso entrar?"). Em inglês o CAN vai para a frente: CAN I...?' } } },
        { words: ['IS', 'I'], result: { type: 'silent', target: 'gate', tip: { en: 'Is I? No. Can I?', pt: 'Para pedir licença (posso?), a pergunta começa com CAN.' } } },
        { words: ['*', '*'], result: { type: 'silent', target: 'gate', tip: { en: 'Can I...?', pt: 'Posso entrar? = CAN I COME IN? Primeiro o CAN, depois quem (I).' } } },
      ],
    },
    // as quatro portas do salão: a pergunta é para a porta (você = YOU). A de verdade diz YES, I AM; o mímico, NO, I AM NOT
    hall: {
      kind: 'pedestal', look: 'castledoor', title: 'ASK THE DOOR', inscription: 'IS IT A DOOR?', quiet: true, mold: ['_', '_', 'A', '_', '?'], consume: false, reusable: true,
      accept: [{ words: ['ARE', 'YOU', 'DOOR'], result: { type: 'ask', target: 'door' } }],
      enact: [
        { words: ['YOU', 'ARE', 'DOOR'], result: { type: 'silent', target: 'door', tip: { en: 'That is not a question!', pt: '"Você é uma porta?" em português é só o tom. Em inglês o verbo vai para a frente: ARE YOU...?' } } },
        { words: ['IS', 'YOU', 'DOOR'], result: { type: 'silent', target: 'door', tip: { en: 'You? Then are!', pt: 'Com YOU o verbo é ARE: YOU ARE → ARE YOU?' } } },
        { words: ['ARE', 'I', 'DOOR'], result: { type: 'reply', target: 'door', reply: { en: 'No! You are Nexy!', pt: 'Não! Você é a Nexy! (Pergunte sobre a PORTA: você = YOU.)' } } },
        { words: ['CAN', 'YOU', 'DOOR'], result: { type: 'silent', target: 'door', tip: { en: 'Are you a door?', pt: 'CAN é para o que se PODE fazer. Para o que a porta É, use ARE.' } } },
        { words: ['*', '*', '*'], result: { type: 'silent', target: 'door', tip: { en: 'Ask the door: are you...?', pt: 'Fale com a porta (você = YOU): ARE YOU A DOOR?' } } },
      ],
    },
  },
  // a ordem dos enfeites importa: o que vem antes fica atrás
  decor: [
    // A · a ponte levadiça: tochas na borda, a guarita com ameias e bandeiras
    { kind: 'torch', c: 1, r: 26 }, { kind: 'torch', c: 14, r: 26 },
    { kind: 'crenel', c: 32, r: 12, w: 6 },
    { kind: 'banner', c: 33, r: 14, h: 5, rune: 'ASK', wind: true }, { kind: 'banner', c: 36, r: 14, h: 5, rune: '?', wind: true, out: true },
    // o pátio: estátuas mudas, a placa da frase de pedra e as tochas do terraço
    { kind: 'statue', c: 42, r: 25 }, { kind: 'statue', c: 46, r: 25 },
    { kind: 'torch', c: 62, r: 20 }, { kind: 'torch', c: 74, r: 20 },
    { kind: 'arch', c: 74, r: 17, w: 4, h: 7 },
    // B · o salão das portas: vitrais que são telas (palavras roubadas passando), a placa, lustres e correntes
    { kind: 'screen', c: 81, r: 11, w: 3, h: 6 }, { kind: 'screen', c: 118, r: 11, w: 3, h: 4 },
    { kind: 'carve', c: 100, r: 18, w: 6, text: 'IS IT A DOOR?', sub: 'ASK. IT MUST ANSWER.' },
    { kind: 'chain', c: 98, r: 10, h: 5 }, { kind: 'chain', c: 106, r: 10, h: 4 }, { kind: 'chain', c: 114, r: 10, h: 3 },
    { kind: 'torch', c: 91, r: 19 }, { kind: 'torch', c: 119, r: 19 },
    // o corredor: o primeiro retrato e a porta da galeria (fechada por enquanto)
    { kind: 'portrait', c: 140, r: 13, w: 3, h: 4 }, { kind: 'portrait', c: 150, r: 13, w: 3, h: 4 },
    { kind: 'sealed', c: 158, r: 17, w: 4, h: 7 },
  ],
};
