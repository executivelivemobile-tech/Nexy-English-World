/* ============================== O CASTELO DO REI DO SILÊNCIO · ASK! (o fim do Mundo 1, depois do Forte) ==============================
   No alto da montanha, acima da cidade, na tempestade. Palavra-mestra: VOICE (o que o Rei perdeu).
   Mecânica nova: a 4ª LEI DAS PALAVRAS (toda pergunta pede uma resposta). Em todo o Mundo 1 o mundo perguntou e a Nexy
   respondeu; aqui ela pergunta, e o que responde é obrigado a dizer a verdade. Item novo: o GANCHO DA PERGUNTA (a Echo
   vira um "?": argolas para balançar, palavras de pedra para puxar). Desafio crescente, na ordem natural em que se
   aprende a perguntar: CAN I...? (2 lacunas, a ordem) → IS IT...? (o verbo pula para a frente, de verdade, com o gancho)
   → ARE YOU A DOOR? (3 lacunas, o verbo certo para YOU e a porta que mente) → WHERE IS THE KEY? (a palavra de pergunta
   certa e ESCUTAR a resposta: o lugar é sorteado) → WHERE IS THE BOOK? (a frase de pedra em três puxões; WHERE THE BOOK IS
   ainda não é pergunta).

   ───────────── LEGENDA DESTA FASE (além da legenda global) ─────────────
     1 2 3     letras V O I (C e E vêm nas próximas seções)
     blocos: a CAN · b I · c IS · d ARE · e YOU · f DOOR
     !         o ATRIL do portão (pergunte: CAN I COME IN?)        D  a PONTE LEVADIÇA (desce quando o portão responde)
     0         argola de ferro (o gancho prende; ↑ ↓ na corda)    w  a escada de palavras do pátio (CASTLE.row1)
     6 7 8 9   as quatro portas do salão (uma é de verdade; as outras são MÍMICOS)
     v         morcego          l  vida          n  mariposa de papel (acorda com barulho)
     g h j     blocos WHERE, WHAT, WHO          Y  o retrato do guarda (WHERE IS THE KEY?)   Z  o retrato do Rei jovem (WHO IS HE?)
     K T S     os lugares da chave: o relógio, a mesa, as estátuas (↑ LOOK)      L  a luminária (o gancho a sacode)
     r         a frase de pedra da biblioteca (CASTLE.row2)
     % & $ (   poderes WINGS, LASER, HAMMER, CLOCK (o bloco volta a encher)      )  a STAR (invisível, segredo)
   As portas usam o mesmo painel (doors.hall); a de verdade é sorteada a cada visita (Castle.realDoor). */
LEVELS.castle = {
  id: 'castle', world: 1, tag: 'WORLD 1 · CASTLE', name: 'ASK!', masterWord: 'VOICE', music: 'castle', bg: 'castle', barMax: 14, seal: true, hook: true,
  // 380 colunas × 36 linhas: a ponte, o pátio, o salão das portas, a galeria, a biblioteca, a sala das lembranças e o
  // salão do trono. O chão de fora fica na linha 30; o do salão à biblioteca, na 24; o da sala e do trono, na 16.
  map: [
/*MAP:castle*/
  ],
  inside: [[76, 327]],                 // colunas com o fundo de dentro do castelo (o resto é a montanha na tempestade)
  library: [210, 299],                 // o fundo de estantes (e o silêncio: correr e cair de alto acordam as mariposas)
  zones: [{ c0: 210, c1: 299, muffle: true, dark: 0.35 }, { c0: 330, c1: 377, boost: true }],
  extraLetters: 2, extraExits: 1,
  extraWords: ['NOBODY', 'BED', 'TABLE', 'CLOCK', 'BOX', 'THRONE', 'HELLO', 'VOICE', 'FLAME', 'SING', 'HAPPY'],   // HELLO e as do fim saem na cena do Rei; C e E não estão no mapa: saem do retrato do Rei e do livro da biblioteca
  wind: { c0: 0, c1: 37 },             // as rajadas de vento (empurram para trás) na ponte levadiça
  extraCreatures: ['MIMIC'],           // sai de uma porta que mentia
  // os lugares onde a chave da galeria pode estar (sorteado a cada visita: Castle.keySpot); o retrato diz onde
  keySpots: {
    clock: { en: 'It is behind the clock.', pt: 'Está atrás do relógio.' },
    table: { en: 'It is under the table.', pt: 'Está embaixo da mesa.' },
    lamp: { en: 'It is on the lamp.', pt: 'Está em cima da luminária. (O gancho sacode a luminária.)' },
    statues: { en: 'It is between the statues.', pt: 'Está entre as estátuas.' },
  },
  blocks: {
    'a': { block: 'question', content: { word: 'CAN' } },
    'b': { block: 'question', content: { word: 'I' } },
    'c': { block: 'question', content: { word: 'IS' } },
    'd': { block: 'question', content: { word: 'ARE' } },
    'e': { block: 'question', content: { word: 'YOU' } },
    'f': { block: 'question', content: { word: 'DOOR' } },
    'g': { block: 'question', content: { word: 'WHERE' } },
    'h': { block: 'question', content: { word: 'WHAT' } },
    'j': { block: 'question', content: { word: 'WHO' } },
    // os poderes do castelo (os blocos voltam a encher); a STAR fica escondida na galeria
    '%': { block: 'question', content: { power: 'wings', refill: 6 } },
    '&': { block: 'question', content: { power: 'laser', refill: 6 } },
    '$': { block: 'question', content: { power: 'hammer', refill: 6 } },
    '(': { block: 'question', content: { power: 'clock', refill: 6 } },
    ')': { block: 'invisible', content: { power: 'star' }, secret: 'castle-star' },
    // E · a sala das lembranças: as preposições (as palavras da 1-3 voltam) e os dois poderes novos
    'k': { block: 'question', content: { word: 'UNDER' } },
    'q': { block: 'question', content: { word: 'ON' } },
    'x': { block: 'question', content: { word: 'BEHIND' } },
    'y': { block: 'question', content: { word: 'IN' } },
    '^': { block: 'question', content: { power: 'mirror', refill: 6 } },
    '~': { block: 'question', content: { power: 'boomerang', refill: 6 } },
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
    'n': { entity: 'moth', respawn: 'offscreen' },
    'Y': { entity: 'pedestal', door: 'guard', look: 'portrait', who: 'guard' },
    'Z': { entity: 'pedestal', door: 'king', look: 'portrait', who: 'king' },
    'K': { entity: 'spot', spot: 'clock', door: 'spot1' }, 'T': { entity: 'spot', spot: 'table', door: 'spot2' }, 'S': { entity: 'spot', spot: 'statues', door: 'spot3' },
    'L': { entity: 'lamp' },
    'r': { entity: 'wordrow', row: 'row2', slot: 4, rise: 0, ring: [276, 12], letter: 4 },
    // a sala das lembranças: as coisas da sala (↑ pergunta ao espelho: IS IT _ THE BED?)
    'U': { entity: 'thing', noun: 'BED', door: 'memBED' }, 'V': { entity: 'thing', noun: 'TABLE', door: 'memTABLE' },
    'G': { entity: 'thing', noun: 'CLOCK', door: 'memCLOCK' }, 'H': { entity: 'thing', noun: 'BOX', door: 'memBOX' },
    // o salão do trono: o atril das perguntas, o Rei e as luminárias que o gancho derruba
    '@': { entity: 'pedestal', door: 'throne', look: 'ask' },
    'Q': { entity: 'king', boss: true },
    'J': { entity: 'lamp', drop: true },
  },
  targets: {
    // a grade da porta da galeria: sobe quando a Nexy chega com a chave
    gallerygate: { kind: 'rune', c: 205, r: 23, anchor: 'left', state: 'big', big: { w: 2, h: 6 }, small: { w: 0, h: 0 }, hFirst: true, look: 'portcullis' },
    // a porta do trono: sobe quando a caixinha de música do Rei toca
    thronegate: { kind: 'rune', c: 328, r: 15, anchor: 'left', state: 'big', big: { w: 2, h: 6 }, small: { w: 0, h: 0 }, hFirst: true, look: 'portcullis' },
  },
  // a porta de verdade leva ao corredor
  warp: { c: 131, r: 23 },
  hints: [
    { c: 8, r: 21, en: 'ASK!', pt: 'aperte ↑ no atril e pergunte ao portão se pode entrar', until: 'gate' },
    { c: 16, r: 27, en: 'E · HOOK', pt: 'outro caminho: as argolas (E prende o gancho; ↑ ↓ na corda; pule para soltar)', until: 'gate' },
    { c: 44, r: 24, en: 'PULL THE VERB', pt: 'embaixo de uma pedra, aperte E: ela troca de lugar com a da esquerda', until: 'row1' },
    { c: 90, r: 17, en: 'ASK EACH DOOR', pt: '↑ numa porta: a pergunta a obriga a dizer a verdade', until: 'hallopen' },
    { c: 155, r: 16, en: 'WHERE · WHAT · WHO', pt: 'WHERE = onde · WHAT = o quê · WHO = quem', until: 'guard' },
    { c: 168, r: 17, en: 'LISTEN!', pt: 'o retrato responde em inglês: escute onde está a chave e vá até lá (↑ LOOK)', until: 'key' },
    { c: 216, r: 18, en: 'SHH!', pt: 'correr e cair de alto fazem barulho e acordam as mariposas de papel: ande devagar', until: 'row2' },
    { c: 264, r: 21, en: 'WHERE FIRST', pt: 'embaixo das pedras, puxe com o gancho: primeiro a palavra de pergunta, depois o verbo', until: 'row2' },
    { c: 302, r: 10, en: 'YES OR NO?', pt: 'pare em cada coisa da sala e pergunte ao espelho: IS IT UNDER THE BED?', until: 'music' },
    { c: 333, r: 9, en: 'ASK THE KING', pt: 'o Rei não fala, mas o castelo responde por ele: pergunte no atril (↑)', until: 'throne' },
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
    // C · o retrato do guarda: a pergunta pelo LUGAR (WHERE). WHAT e WHO também são perguntas, mas sobre outra coisa
    guard: {
      kind: 'pedestal', look: 'portrait', quiet: true, title: 'ASK THE PORTRAIT', inscription: 'THE DOOR IS LOCKED.', mold: ['_', 'IS', 'THE', 'KEY', '?'], consume: false, reusable: true,
      accept: [{ words: ['WHERE'], result: { type: 'ask', target: 'portrait' } }],
      enact: [
        { words: ['WHAT'], result: { type: 'reply', target: 'portrait', reply: { en: 'It is a key. A gold key!', pt: 'É uma chave. Uma chave dourada! (WHAT = o quê. Para saber ONDE: WHERE.)' } } },
        { words: ['WHO'], result: { type: 'silent', target: 'portrait', tip: { en: 'Who? A key is not a person!', pt: 'WHO = quem (para pessoas). Para saber o LUGAR: WHERE = onde.' } } },
        { words: ['*'], result: { type: 'silent', target: 'portrait', tip: { en: 'Where is it?', pt: 'Para saber onde está, a pergunta começa com WHERE.' } } },
      ],
    },
    // o retrato do Rei jovem (opcional): WHO IS HE? A resposta conta o começo da história (e a moldura guarda a letra C)
    king: {
      kind: 'pedestal', look: 'portrait', quiet: true, title: 'ASK THE PORTRAIT', inscription: 'A KING?', mold: ['_', 'IS', 'HE', '?'], consume: false, reusable: true,
      accept: [{ words: ['WHO'], result: { type: 'ask', target: 'king', reply: { en: 'He is the King. Yesterday, he was happy.', pt: 'Ele é o Rei. Ontem, ele era feliz. (E hoje?)' } } }],
      enact: [
        { words: ['WHAT'], result: { type: 'reply', target: 'king', reply: { en: 'He is not a thing!', pt: 'Ele não é uma coisa! (WHAT é para coisas. Para pessoas: WHO.)' } } },
        { words: ['WHERE'], result: { type: 'reply', target: 'king', reply: { en: 'He is here, in the picture!', pt: 'Ele está aqui, no quadro! (WHERE = onde. Para saber QUEM ele é: WHO.)' } } },
        { words: ['*'], result: { type: 'silent', target: 'king', tip: { en: 'Who is he?', pt: 'Para saber QUEM é: WHO.' } } },
      ],
    },
    // o salão do trono: o atril troca a pergunta a cada rodada (King.live)
    throne: {
      kind: 'pedestal', look: 'ask', title: 'ASK THE KING', inscription: 'I AM BIG.', mold: ['_', 'YOU', 'BIG', '?'], consume: false, reusable: true,
      live: def => King.live(def),
      accept: [{ words: ['ARE'], result: { type: 'ask', target: 'king' } }],
      enact: [],
    },
    // os lugares da chave (↑ LOOK procura; o painel não abre)
    spot: { kind: 'pedestal', look: 'search', quiet: true, title: 'LOOK', inscription: 'WHERE IS THE KEY?', mold: ['?'], accept: [], enact: [] },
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
    // o corredor: os primeiros retratos (a boca apagada)
    { kind: 'portrait', c: 138, r: 13, w: 3, h: 4 }, { kind: 'portrait', c: 145, r: 13, w: 3, h: 4 },
    // C · a galeria: vitrais, os nomes das coisas (pré-ensino: imagem + palavra) e mais retratos mudos
    { kind: 'screen', c: 151, r: 10, w: 3, h: 6 }, { kind: 'screen', c: 182, r: 9, w: 3, h: 5 },
    { kind: 'portrait', c: 174, r: 11, w: 3, h: 4 }, { kind: 'portrait', c: 190, r: 10, w: 2, h: 3 },
    { kind: 'clock', c: 170, r: 19 }, { kind: 'table', c: 177, r: 21, w: 4 }, { kind: 'statue', c: 193, r: 19 }, { kind: 'statue', c: 197, r: 19 },
    { kind: 'tag', c: 170, r: 17, w: 2, text: 'CLOCK' }, { kind: 'tag', c: 178, r: 19, w: 2, text: 'TABLE' }, { kind: 'tag', c: 189, r: 15, w: 2, text: 'LAMP' }, { kind: 'tag', c: 194, r: 16, w: 3, text: 'STATUES' },
    { kind: 'torch', c: 160, r: 19 }, { kind: 'torch', c: 203, r: 19 },
    // D · a biblioteca: as placas de silêncio e a porta da torre (fechada por enquanto)
    { kind: 'carve', c: 214, r: 13, w: 5, text: 'SHH!', sub: 'THE LIBRARY OF SILENCE' },
    { kind: 'tag', c: 263, r: 14, w: 4, text: 'BOOK?' },
    { kind: 'arch', c: 293, r: 9, w: 3, h: 7 },
    // E · a sala das lembranças: o espelho grande na parede do fundo e as coisas do Rei, com o nome de cada uma
    { kind: 'mirrorwall', c: 309, r: 8, w: 4, h: 4 },
    { kind: 'bed', c: 303, r: 13, w: 4 }, { kind: 'table', c: 309, r: 13, w: 3 }, { kind: 'clock', c: 317, r: 11 }, { kind: 'chest', c: 321, r: 14, w: 3 },
    { kind: 'tag', c: 304, r: 12, w: 2, text: 'BED' }, { kind: 'tag', c: 310, r: 12, w: 1, text: 'TABLE' }, { kind: 'tag', c: 318, r: 10, w: 1, text: 'CLOCK' }, { kind: 'tag', c: 322, r: 13, w: 1, text: 'BOX' },
    { kind: 'torch', c: 300, r: 11 }, { kind: 'torch', c: 326, r: 11 },
    // F · o salão do trono: o trono, as estátuas, a placa da porta e as bandeiras na tempestade
    { kind: 'throne', c: 368, r: 9, w: 6, h: 7 },
    { kind: 'statue', c: 348, r: 11 }, { kind: 'statue', c: 352, r: 11 },
    { kind: 'tag', c: 370, r: 7, w: 2, text: 'THRONE' }, { kind: 'tag', c: 350, r: 9, w: 2, text: 'STATUES' }, { kind: 'tag', c: 357, r: 8, w: 2, text: 'LAMP' }, { kind: 'tag', c: 331, r: 8, w: 2, text: 'DOOR' },
    { kind: 'banner', c: 340, r: 2, h: 6, rune: '?', wind: true, out: true }, { kind: 'banner', c: 362, r: 2, h: 6, rune: 'WHO', wind: true },
  ],
};
// as coisas da sala das lembranças: cada uma tem o seu painel (IS IT _ THE BED?); o espelho responde YES ou NO
for (const noun of Object.keys(CASTLE.memory.things)) {
  const preps = ['UNDER', 'ON', 'BEHIND', 'IN'];
  LEVELS.castle.doors['mem' + noun] = {
    kind: 'pedestal', look: 'thing', quiet: true, title: 'ASK THE MIRROR', inscription: 'WHERE IS THE MUSIC BOX?', mold: ['_', 'IT', '_', 'THE', noun, '?'], consume: false, reusable: true,
    accept: preps.map(p => ({ words: ['IS', p], result: { type: 'ask', target: 'memory', noun, prep: p } })),
    enact: [
      { words: ['ARE', '*'], result: { type: 'silent', target: 'memory', tip: { en: 'It? Then is!', pt: 'IT pede IS: IS IT...?' } } },
      { words: ['CAN', '*'], result: { type: 'silent', target: 'memory', tip: { en: 'Is it...?', pt: 'Você quer saber onde algo ESTÁ: IS IT...?' } } },
      { words: ['*', '*'], result: { type: 'silent', target: 'memory', tip: { en: 'Is it under...? on...?', pt: 'Primeiro IS, depois o lugar: UNDER, ON, BEHIND ou IN.' } } },
    ],
  };
}
