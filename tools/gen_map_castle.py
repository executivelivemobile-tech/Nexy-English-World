# Gera src/levels/castle.map (O CASTELO DO REI DO SILÊNCIO · o fim do Mundo 1).
# Uso: python3 tools/gen_map_castle.py src/levels/castle.map
# Legenda desta fase em src/19_level_castle.js. O chão de fora (a montanha, o pátio) fica na linha 30; o salão e o
# corredor, na 24 (o terraço). Mecânica: a 4ª LEI (toda pergunta pede uma resposta) e o GANCHO DA PERGUNTA.
# Sempre há outro caminho, mais difícil: as argolas da ponte levadiça (A), as argolas sobre o poço (pátio) e as
# argolas do teto do salão até a janela alta (B).
import sys
W, H = 170, 36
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
# a frase de pedra: 4 pedras de 3 colunas (c49-60) em escada (linhas 27, 26, 25, 24) até o terraço (linha 24).
# Na ordem da frase são fantasmas; a Nexy anda embaixo delas e puxa (gancho) a pedra que está sobre a cabeça.
put(49, 27, 'w')
# outro caminho: duas argolas até o alto do terraço (6 linhas acima do pátio)
put(54, 21, '0'); put(58, 18, '0')
put(57, 17, '2')                          # letra O (no balanço das argolas, ou do "?" no alto da escada)
orbs(29, [42, 44, 46])

# ---------------- O TERRAÇO E O SALÃO DAS PORTAS (60-127): ARE YOU A DOOR? ----------------
fill(61, 169, 24, 35, '#')                # o terraço e o chão do castelo (6 linhas acima do pátio)
fill(76, 169, 0, 9, '#')                  # o teto do salão e do corredor
fill(76, 77, 10, 19, '#')                 # a parede da fachada (a entrada: linhas 20-23)
orbs(23, [65, 67, 69, 71])
put(79, 23, 'F')
put(82, 20, 'd'); put(85, 20, 'e'); put(88, 20, 'f')  # ARE, YOU, DOOR
for x, ch in [(93, '6'), (100, '7'), (107, '8'), (114, '9')]: put(x, 23, ch)   # as quatro portas (uma é de verdade)
put(104, 11, 'v')                         # morcego
# outro caminho: argolas no teto até a sacada e a janela alta da parede
put(98, 15, '0'); put(106, 14, '0'); put(114, 13, '0')
put(110, 12, '3')                         # letra I (no balanço do teto)
fill(119, 123, 16, 16, '=')               # a sacada da janela
put(121, 15, 'l')                         # uma vida, na sacada
fill(124, 127, 10, 23, '#'); fill(124, 127, 13, 15, '.')   # a parede do salão e a janela (linhas 13-15)
orbs(19, [82, 85, 88]); orbs(22, [96, 103, 110, 117])

# ---------------- O CORREDOR (128-169): a saída do salão; a Galeria vem na próxima entrega ----------------
put(132, 23, 'F')
orbs(22, [136, 138, 140, 146, 148, 150])
fill(162, 169, 10, 23, '#')               # a porta da galeria (fechada por enquanto)

rows = [''.join(r) for r in m]
out = sys.argv[1] if len(sys.argv) > 1 else 'src/levels/castle.map'
with open(out, 'w') as f: f.write('\n'.join(rows) + '\n')
print(f'{out}: {W}x{H}')
