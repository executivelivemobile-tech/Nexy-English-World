# Gera src/levels/castle.map (O CASTELO DO REI DO SILÊNCIO · o fim do Mundo 1).
# Uso: python3 tools/gen_map_castle.py src/levels/castle.map
# Legenda desta fase em src/19_level_castle.js. O chão de fora (a montanha, o pátio) fica na linha 30; o salão e o
# corredor, na 24 (o terraço). Mecânica: a 4ª LEI (toda pergunta pede uma resposta) e o GANCHO DA PERGUNTA.
# Sempre há outro caminho, mais difícil: as argolas da ponte levadiça (A), as argolas sobre o poço (pátio) e as
# argolas do teto do salão até a janela alta (B).
import sys
W, H = 380, 36
m = [['.' for _ in range(W)] for _ in range(H)]
def put(x, y, c):
    assert m[y][x] == '.', f'overlap at {x},{y}: {m[y][x]} -> {c}'
    m[y][x] = c
def fill(x1, x2, y1, y2, c):
    for y in range(y1, y2 + 1):
        for x in range(x1, x2 + 1):
            m[y][x] = c
def orbs(y, xs):
    for x in xs: put(x, y, 'o')

# ---------------- A · A PONTE LEVADIÇA (0-37): NOBODY CAN COME IN. → CAN I COME IN? ----------------
fill(0, 14, 30, 35, '#')                  # a borda da montanha (o abismo vem depois)
put(2, 29, 'P')
put(4, 26, 'a'); put(7, 26, 'b'); put(10, 26, 'c')    # CAN, I, IS (o IS é a palavra que engana)
put(13, 29, '!')                          # o ATRIL: pergunte ao portão
# o abismo (c15-31): a ponte levadiça (D) desce sobre ele quando o portão responde
put(31, 30, 'D')
# outro caminho: as argolas das correntes da ponte, no vento, até o telhado da guarita
put(18, 24, '0'); put(22, 21, '0'); put(26, 17, '0'); put(29, 11, '0')
put(24, 18, '1')                          # letra V (no balanço entre as argolas)
fill(32, 37, 12, 35, '#'); fill(32, 37, 25, 29, '.')   # a guarita: a passagem do portão (5 de altura) e o telhado (linha 12)
orbs(28, [6, 9, 12]); orbs(10, [33, 34, 35, 36])

# ---------------- O PÁTIO (38-60): a escada de palavras IT IS A BRIDGE → IS IT A BRIDGE? ----------------
fill(38, 60, 30, 35, '#')
put(40, 29, 'F')
put(44, 26, '%')                          # WINGS (planar: ajuda nas argolas do outro caminho)
# a frase de pedra: 4 pedras de 3 colunas (c49-60) em escada (linhas 27, 26, 25, 24) até o terraço (linha 24).
# Na ordem da frase são fantasmas; a Nexy anda embaixo delas e puxa (gancho) a pedra que está sobre a cabeça.
put(49, 27, 'w')
# outro caminho: duas argolas até o alto do terraço (6 linhas acima do pátio)
put(54, 21, '0'); put(58, 18, '0')
put(57, 17, '2')                          # letra O (no balanço das argolas, ou do "?" no alto da escada)
orbs(29, [42, 44, 46])

# ---------------- O TERRAÇO E O SALÃO DAS PORTAS (60-127): ARE YOU A DOOR? ----------------
fill(61, 299, 24, 35, '#')                # o terraço e o chão do castelo (6 linhas acima do pátio)
fill(76, 149, 0, 9, '#')                  # o teto do salão e do corredor
fill(150, 209, 0, 7, '#')                 # o teto da galeria (mais alto)
fill(210, 299, 0, 3, '#')                 # o teto da biblioteca (bem alto: estantes até lá em cima)
fill(76, 77, 10, 19, '#')                 # a parede da fachada (a entrada: linhas 20-23)
orbs(23, [65, 67, 69, 71])
put(79, 23, 'F')
put(82, 20, 'd'); put(85, 20, 'e'); put(88, 20, 'f')  # ARE, YOU, DOOR
put(91, 20, '&')                          # LASER (contra os mímicos)
for x, ch in [(93, '6'), (100, '7'), (107, '8'), (114, '9')]: put(x, 23, ch)   # as quatro portas (uma é de verdade)
put(104, 11, 'v')                         # morcego
# outro caminho: argolas no teto até a sacada e a janela alta da parede
put(98, 15, '0'); put(106, 14, '0'); put(114, 13, '0')
put(110, 12, '3')                         # letra I (no balanço do teto)
fill(119, 123, 16, 16, '=')               # a sacada da janela
put(121, 15, 'l')                         # uma vida, na sacada
fill(124, 127, 10, 23, '#'); fill(124, 127, 13, 15, '.')   # a parede do salão e a janela (linhas 13-15)
orbs(19, [82, 85, 88]); orbs(22, [96, 103, 110, 117])

# ---------------- O CORREDOR (128-149): a saída do salão ----------------
put(132, 23, 'F')
orbs(22, [136, 138, 140, 146, 148])

# ---------------- C · A GALERIA DOS RETRATOS (150-209): WHERE IS THE KEY? (o retrato responde: escute) ----------------
put(152, 20, 'g'); put(155, 20, 'h'); put(158, 20, 'j')   # WHERE, WHAT, WHO
put(162, 23, 'Y')                         # o RETRATO DO GUARDA (ele sabe onde está a chave; o lugar é sorteado a cada visita)
put(166, 23, 'F')
put(167, 20, '$')                         # HAMMER (contra os morcegos dos esconderijos errados)
put(184, 20, ')')                         # a STAR escondida (bloco invisível: o pulso mostra)
put(171, 23, 'K')                         # o relógio (BEHIND THE CLOCK)
put(179, 23, 'T')                         # a mesa (UNDER THE TABLE)
put(187, 14, 'L')                         # a luminária, presa no teto (ON THE LAMP: o gancho a sacode)
put(195, 23, 'S')                         # entre as estátuas (BETWEEN THE STATUES)
put(201, 23, 'Z')                         # o retrato do Rei jovem (WHO IS HE?): a moldura se abre e mostra a letra C
fill(205, 206, 8, 17, '#')                # a parede da porta da galeria (a grade: o alvo gallerygate, c205-206 L18-23)
orbs(22, [168, 175, 183, 191, 198]); orbs(12, [185, 186, 188, 189])

# ---------------- D · A BIBLIOTECA DO SILÊNCIO (210-299): WHERE IS THE BOOK? (três puxões) ----------------
put(212, 23, 'F')
put(217, 20, '(')                         # CLOCK (o tempo para: as mariposas ficam paradas no ar)
# estantes (plataformas) até a borda da esquerda (linha 16); as mariposas de papel dormem nelas
fill(232, 236, 21, 21, '='); fill(240, 244, 18, 18, '='); fill(248, 252, 21, 21, '=')
fill(254, 262, 16, 23, '#')               # a borda da esquerda (topo na linha 16)
put(234, 20, 'n'); put(242, 17, 'n'); put(258, 15, 'n'); put(227, 23, 'n')
# o vão (c263-274): a frase de pedra THE BOOK · IS · WHERE (3 pedras de 4 colunas) na linha 16; embaixo, o chão da biblioteca
put(263, 16, 'r')
# outro caminho: argolas sobre o vão (com uma mariposa por perto)
put(266, 11, '0'); put(272, 10, '0'); put(269, 7, 'n')
fill(275, 299, 16, 23, '#')               # a borda da direita (topo na linha 16) e a saída para a torre
fill(296, 299, 4, 11, '#')                # a parede da biblioteca (a passagem para a sala: linhas 12-15)
put(278, 15, 'F')
orbs(23, [216, 218, 220, 222, 238, 246]); orbs(15, [280, 282, 284, 286])

# ---------------- E · A SALA DAS LEMBRANÇAS (300-327): IS IT UNDER THE BED? (o espelho só diz YES ou NO) ----------------
fill(300, 379, 16, 35, '#')               # o chão da sala e do terraço do trono (linha 16)
fill(296, 327, 0, 7, '#')                 # o teto da sala (o espelho fica na parede do fundo)
put(301, 15, 'F')
put(303, 12, 'k'); put(306, 12, 'q'); put(309, 12, 'x'); put(312, 12, 'y')   # UNDER, ON, BEHIND, IN
# as coisas da sala (o espelho responde sobre cada uma): a cama, a mesa, o relógio, o baú
put(305, 15, 'U'); put(311, 15, 'V'); put(317, 15, 'G'); put(322, 15, 'H')
put(320, 12, '^')                         # MIRROR (o poder novo: devolve os tiros)
put(325, 12, '~')                         # BOOMERANG (o poder novo: vai, acerta, volta e traz o que pegou)
orbs(14, [302, 308, 314, 320])

# ---------------- F · O SALÃO DO TRONO (328-379): o REI DO SILÊNCIO (a céu aberto, na tempestade) ----------------
fill(328, 329, 0, 9, '#')                 # a parede da sala (a porta do trono: o alvo thronegate, c328-329 L10-15)
fill(378, 379, 0, 15, '#')                # a parede do fim
put(331, 15, 'F')
put(334, 15, '@')                         # o ATRIL DO TRONO (as perguntas para o Rei)
put(366, 9, 'Q')                          # o REI DO SILÊNCIO (dorme no trono)
put(342, 5, 'J'); put(358, 5, 'J')        # luminárias (o gancho as derruba no Rei)
orbs(15, [338, 346, 354, 362])

rows = [''.join(r) for r in m]
out = sys.argv[1] if len(sys.argv) > 1 else 'src/levels/castle.map'
with open(out, 'w') as f: f.write('\n'.join(rows) + '\n')
print(f'{out}: {W}x{H}')
