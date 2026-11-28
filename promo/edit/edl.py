"""Lista de cortes (EDL) dos anúncios. Tempos em segundos; 1 compasso da trilha = 1,6 s.

Cada cena gravada tem seus tempos medidos (veja promo/capture/scenes.js):
  fort_hook   1,35 a pedra cai · 2,3 e 3,0 pulinhos · 4,4 painel · 5,2 CAN · 6,0 confirma · 7,6 a lei muda ·
              9,0 primeiro salto · 10,1 salto do fosso
  city_box    1,0 painel · 1,8 UNDER · 2,6 confirma · 4,25 a caixa voa (com raio) · 5,0 pousa · 7,5 sobe
  palace_bridge 1,0 painel · 1,7 WAS · 2,4 BRIDGE · 3,2 confirma · 4,8 a ponte volta · 6,6 corre
  sentinel    1,0 acorda · 2,6 luta (a Nexy perto dele) · 5,4 terminal · 6,2 NEXT TO · 7,0 confirma · 8,6 puxado ao chão · 11,2 golpe e queda
  hello_birth 1,2 painel · 2,0 HELLO · 2,8 confirma · 4,4 cena · 8,5 a Echo nasce
"""
import numpy as np

from compose import (BAR, CY, MAG, MAG_GLOW, WHITE, F, Fx, Shot, fit, place, read_wav, reverb, sentence_img, sfx,
                     text_img, voice, endcard, RAW, WORK, SR)
import os

SX, SY = 3072, 1728
MID = (SX / 2, SY / 2)


# ------------------------------------------------------------------------------------------------ legendas
def zones(layout, W, H):
    """Onde cada tipo de texto mora em cada formato (longe dos botões do TikTok/Reels)."""
    if layout == 'v':
        band_y, band_h = int(H * 0.195), int(W * 1.25)
        return dict(head=(W / 2, band_y * 0.56), headw=W * 0.92, headsize=78,
                    sent=(W / 2, band_y + band_h * 0.74), sentw=W * 0.9, sentsize=58,
                    gloss=(W / 2, band_y + band_h * 0.74 + 96), glosssize=46,
                    card=(W / 2, H * 0.47), cardsize=96, cardw=W * 0.9)
    return dict(head=(W / 2, H * 0.12), headw=W * 0.8, headsize=66,
                sent=(W / 2, H * 0.76), sentw=W * 0.74, sentsize=56,
                gloss=(W / 2, H * 0.86), glosssize=40,
                card=(W / 2, H * 0.5), cardsize=92, cardw=W * 0.8)


def head(lines, t0, t1, anim='pop'):
    def draw(c, t, W, H, layout):
        z = zones(layout, W, H)
        im = fit(lambda s: text_img(lines, 'head', s), z['headsize'], z['headw'])
        place(c, im, z['head'][0], z['head'][1], t, t0, t1, anim)
    return dict(t0=t0, t1=t1, draw=draw, kind='head', what=' / '.join(lines))


def sent(tokens, pill, gloss, t0, t1, gloss_at=None, high=None):
    """A frase em inglês (e o português embaixo). high=(t0, t1): nesse trecho ela sobe para o alto da cena
    (no palácio o chão, onde a ponte aparece, fica embaixo da legenda)."""
    def draw(c, t, W, H, layout):
        z = zones(layout, W, H)
        sx, sy = z['sent']
        gx, gy = z['gloss']
        if high and high[0] <= t <= high[1]:
            up = sy - (z['head'][1] + (z['sent'][1] - z['head'][1]) * 0.32 if layout == 'v' else H * 0.3)
            sy, gy = sy - up, gy - up
        im = fit(lambda s: sentence_img(tokens, s, pill), z['sentsize'], z['sentw'])
        place(c, im, sx, sy, t, t0, t1, 'slam')
        if gloss:
            g = fit(lambda s: text_img([gloss], 'body', s, color=(240, 236, 248), hl=MAG_GLOW, shadow=0.9), z['glosssize'], z['sentw'])
            place(c, g, gx, gy, t, gloss_at or t0 + 0.25, t1, 'rise')
    return dict(t0=t0, t1=t1, draw=draw, kind='sent', what=' '.join(tokens))


def card(lines, t0, t1):
    def draw(c, t, W, H, layout):
        z = zones(layout, W, H)
        im = fit(lambda s: text_img(lines, 'head', s, gap=1.12), z['cardsize'], z['cardw'])
        place(c, im, z['card'][0], z['card'][1], t, t0, t1, 'slam')
    return dict(t0=t0, t1=t1, draw=draw, kind='card', what=' / '.join(lines))


def end(t0, t1):
    def draw(c, t, W, H, layout):
        link = os.environ.get('CTA_LINK') or {'v': 'LINK NA BIO', 'f': 'TOQUE EM SAIBA MAIS', 'h': 'LINK NA DESCRIÇÃO'}[layout]
        c.alpha_composite(endcard(W, H, t, t0, layout in ('v', 'f'), link))
    return dict(t0=t0, t1=t1, draw=draw)


# ------------------------------------------------------------------------------------------------ áudio
def stem(name):
    for f in (name + '.sfx.wav', name + '.wav'):
        p = os.path.join(RAW, f)
        if os.path.exists(p):
            return read_wav(p)
    return None


_ST = {}


def stem_cut(name, a, b):
    if name not in _ST:
        _ST[name] = stem(name)
    s = _ST[name]
    if s is None:
        return np.zeros((1, 2), np.float32)
    return s[int(a * SR):int(b * SR)]


def drone(dur, f0=41.2):
    """Tensão antes do drop: um Mi grave (o tom da trilha de chefe), abrindo devagar."""
    t = np.arange(int(dur * SR)) / SR
    saw = lambda f: 2 * ((t * f) % 1) - 1
    x = 0.5 * saw(f0) + 0.5 * saw(f0 * 1.006) + 0.6 * np.sin(2 * np.pi * f0 / 2 * t)
    # passa-baixa simples que abre com o tempo
    y = np.zeros_like(x)
    a0 = 0.0
    cut = 120 + 700 * (t / dur) ** 2
    alpha = 1 - np.exp(-2 * np.pi * cut / SR)
    for i in range(len(x)):
        a0 += alpha[i] * (x[i] - a0)
        y[i] = a0
    env = np.minimum(1, t / 0.6) * (0.5 + 0.5 * t / dur)
    y *= env * 0.22
    return np.stack([y, y], 1).astype(np.float32)


def end_bed(mix, t0, t_end):
    """No cartão final a trilha continua por baixo (mais baixa) e some só no último segundo."""
    n0, n1, n2, n3 = int(t0 * SR), int((t0 + 0.5) * SR), int((t_end - 1.0) * SR), int(t_end * SR)
    k = np.ones(mix.n, np.float32)
    k[n0:n1] = np.linspace(1, 0.55, n1 - n0)
    k[n1:n2] = 0.55
    k[n2:n3] = np.linspace(0.55, 0, n3 - n2)
    k[n3:] = 0
    mix.music *= k[:, None]


def music(name='music_sentinel.wav', rms=0.11):
    m = read_wav(os.path.join(WORK, name))
    return m * (rms / max(1e-6, float(np.sqrt((m ** 2).mean()))))


def V(mix, t, who, text, gain=1.0, wet=None, part=None):
    a = voice(who, text, part)
    wet = {'door': 0.16, 'echo': 0.05, 'story': 0.03}[who] if wet is None else wet
    mix.say(t, reverb(a, wet), len(a) / SR, who + ': ' + (part and '...' + part or text), gain)


def S(mix, t, name, gain=1.0, bus='fx'):
    mix.add(bus, sfx(name), t, gain)


def shots_audio(mix, shots, gain=0.75):
    """O som do jogo de cada corte. Cortes curtos (< 1,2 s) ficam só com a música: som de jogo picotado vira ruído."""
    for s in shots:
        if s.clip and s.audio and s.speed == 1.0 and s.dur >= 1.2:
            mix.add('fx', stem_cut(s.stem or s.clip, s.src, s.src + s.dur), s.t, gain * s.gain, fade=0.02, fade_out=0.18)


# ------------------------------------------------------------------------------------------------ 30 s
HOOKS = [
    ['O JOGO DISSE QUE ELA', '*NÃO PODE* PULAR.'],
    ['SE VOCÊ NÃO SOUBER INGLÊS,', 'ELA *NÃO PULA*.'],
    ['ESTUDOU INGLÊS E AINDA', 'TRAVA? *JOGA ISSO.*'],
]


def cut30(layout, hook=0):
    fx = Fx()
    sh = [
        # GANCHO: a pedra cai, a Nexy tenta pular e não sai do chão
        Shot(0.0, 3.2, 'fort_hook', 0.9, keys=[(0, 1400, 1080, 1.5), (3.2, 1400, 1060, 1.62)]),
        # o painel: a palavra CAN entra
        Shot(3.2, 3.2, 'fort_hook', 4.5, keys=[(0, SX / 2, SY / 2, 0.88), (3.2, SX / 2, SY / 2, 0.98)]),
        # DROP: a lei muda e a Nexy salta
        Shot(6.4, 3.2, 'fort_hook', 7.5, cam='follow', zoom=1.25, zoom_h=1.05, lead=240, yoff=-60),
        # cartão sobre a corrida
        Shot(9.6, 1.6, 'fort_hook', 10.7, cam='follow', zoom=1.1, lead=200, dim=0.62),
        # a caixa: UNDER THE SIGN
        Shot(11.2, 0.8, 'city_box', 2.1, keys=[(0, SX / 2, SY / 2, 0.86), (0.8, SX / 2, SY / 2, 0.9)]),
        Shot(12.0, 2.4, 'city_box', 4.0, keys=[(0, 1760, SY / 2, 1.0), (1.2, 1760, SY / 2 + 40, 1.12), (2.4, 1700, SY / 2, 1.08)]),
        # a ponte do passado
        Shot(14.4, 0.8, 'palace_bridge', 2.6, keys=[(0, SX / 2, SY / 2, 0.86), (0.8, SX / 2, SY / 2, 0.9)]),
        Shot(15.2, 1.2, 'palace_bridge', 4.75, keys=[(0, 1880, SY / 2, 1.0), (1.2, 1900, SY / 2 + 40, 1.1)], bright=1.35),
        Shot(16.4, 1.2, 'palace_bridge', 7.0, cam='follow', zoom=1.15, lead=260, bright=1.35),
        # o chefe: acorda lá no alto; a resposta o puxa para o chão; o golpe; a queda
        Shot(17.6, 1.6, 'sentinel', 1.6, cam='follow', zoom=1.0, lead=460),
        Shot(19.2, 0.8, 'sentinel', 6.6, keys=[(0, SX / 2, SY / 2, 0.86), (0.8, SX / 2, SY / 2, 0.9)]),
        Shot(20.0, 0.8, 'sentinel', 8.5, cam='follow', zoom=1.0, lead=560),
        Shot(20.8, 3.2, 'sentinel', 10.0, cam='follow', zoom=1.1, lead=260),
        # começa do zero: a Echo nasce do HELLO
        Shot(24.0, 1.6, 'hello_birth', 7.0, cam='follow', zoom=1.3, yoff=-100),
        # cartão final sobre o mapa
        Shot(25.6, 4.4, 'world_map', 0.6, keys=[(0, 1400, SY / 2, 1.0), (4.4, 1600, SY / 2, 1.08)], dim=0.72, audio=False),
    ]
    tx = [
        head(HOOKS[hook], 0.0, 3.15, 'none'),
        head(['SÓ TEM UM JEITO:', 'RESPONDER EM *INGLÊS*.'], 3.2, 6.35),
        head(['ELA RESPONDEU...'], 6.4, 7.85, 'slam'),
        head(['...E AGORA ELA *PODE*.'], 7.9, 9.55, 'slam'),
        sent(['I', 'CAN', 'JUMP.'], 'CAN', 'CAN = *PODE*', 6.45, 9.55),
        card(['CADA FRASE', 'EM INGLÊS', '*MUDA O MUNDO.*'], 9.6, 11.15),
        head(['DIGA ONDE A CAIXA ESTÁ...', '*E ELA VAI.*'], 11.2, 14.35),
        sent(['IT', 'IS', 'UNDER', 'THE', 'SIGN.'], 'UNDER', 'UNDER = *EMBAIXO*', 11.7, 14.35),
        head(['FALE DO PASSADO...', '*E A PONTE VOLTA.*'], 14.4, 17.55),
        sent(['IT', 'WAS', 'A', 'BRIDGE.'], 'WAS', 'WAS = *ERA* (passado)', 15.0, 17.55, high=(15.2, 17.6)),
        head(['ATÉ O CHEFE', '*OBEDECE.*'], 17.6, 23.95),
        sent(['IT', 'IS', 'NEXT TO', 'THE', 'SHIELD.'], 'NEXT TO', 'NEXT TO = *AO LADO*', 19.6, 21.95),
        head(['COMEÇA DO *ZERO*.', 'E É *GRÁTIS*.'], 24.0, 25.55),
        end(25.6, 30.0),
    ]
    fx.flash(0.45, 0.22, WHITE, 0.4); fx.shake(0.45, 0.55, 34)
    fx.flash(4.7, 0.25, MAG_GLOW, 0.35)
    fx.flash(6.4, 0.35, WHITE, 0.9); fx.shake(6.4, 0.5, 30)
    fx.flash(9.6, 0.2, WHITE, 0.5)
    fx.flash(12.25, 0.2, WHITE, 0.45); fx.shake(12.9, 0.3, 18)
    fx.flash(15.25, 0.3, CY, 0.4)
    fx.flash(20.1, 0.25, CY, 0.5); fx.shake(20.3, 0.4, 24)
    fx.flash(22.0, 0.35, WHITE, 0.9); fx.shake(22.0, 0.7, 40)
    fx.flash(25.6, 0.35, WHITE, 0.8)

    def audio(mix, shots):
        shots_audio(mix, shots)
        # antes do drop: o Mi grave crescendo, o coração e o riser até o drop
        mix.add('music', drone(6.4), 0.0, 1.0, fade=0.05)
        S(mix, 0.42, 'impact', 0.8); S(mix, 0.42, 'rumble', 0.5)
        S(mix, 2.5, 'heartbeat', 0.5)
        S(mix, 4.9, 'riser', 0.9)
        V(mix, 0.75, 'door', "YOU CAN'T JUMP.", 1.0)
        V(mix, 3.85, 'echo', 'can', 0.9)
        V(mix, 4.75, 'door', 'I CAN JUMP.', 1.0)
        # o drop: a trilha de chefe do jogo, compasso a compasso
        m = music()
        mix.add('music', m[:int((30.0 - 6.4) * SR)], 6.4, 1.0, fade=0.004)
        S(mix, 6.4, 'impact', 0.75)
        S(mix, 9.6, 'impact', 0.5)
        V(mix, 11.65, 'door', 'IT IS UNDER THE SIGN.', 0.95)
        V(mix, 14.95, 'door', 'IT WAS A BRIDGE.', 0.95)
        V(mix, 19.55, 'door', 'IT IS NEXT TO THE SHIELD.', 0.95)
        S(mix, 22.0, 'impact', 1.0); S(mix, 22.0, 'shatter', 0.6)
        V(mix, 24.1, 'echo', 'Hello! I am Echo.', 0.95)
        # fim: a música cai num acorde e o cartão aparece
        S(mix, 25.6, 'impact', 0.9); S(mix, 25.6, 'goal', 0.9); S(mix, 25.75, 'shimmer', 0.6)
        end_bed(mix, 25.6, 30.0)

    return dict(dur=30.0, shots=sh, texts=tx, fx=fx, audio=audio)


# ------------------------------------------------------------------------------------------------ 15 s
def cut15(layout):
    fx = Fx()
    sh = [
        Shot(0.0, 3.2, 'fort_hook', 0.9, keys=[(0, 1400, 1080, 1.5), (3.2, 1400, 1060, 1.62)]),
        Shot(3.2, 1.6, 'fort_hook', 5.0, keys=[(0, SX / 2, SY / 2, 0.88), (1.6, SX / 2, SY / 2, 0.95)]),
        Shot(4.8, 3.2, 'fort_hook', 7.5, cam='follow', zoom=1.25, zoom_h=1.05, lead=240, yoff=-60),
        Shot(8.0, 1.6, 'city_box', 4.0, keys=[(0, 1760, SY / 2, 1.0), (1.6, 1760, SY / 2 + 30, 1.1)]),
        Shot(9.6, 1.6, 'sentinel', 10.4, cam='follow', zoom=1.1, lead=260),
        Shot(11.2, 3.8, 'world_map', 0.6, keys=[(0, 1400, SY / 2, 1.0), (3.8, 1600, SY / 2, 1.08)], dim=0.72, audio=False),
    ]
    tx = [
        head(['O JOGO DISSE QUE ELA', '*NÃO PODE* PULAR.'], 0.0, 3.15, 'none'),
        head(['SÓ TEM UM JEITO:', 'RESPONDER EM *INGLÊS*.'], 3.2, 4.75),
        head(['...E AGORA ELA *PODE*.'], 4.8, 7.95, 'slam'),
        sent(['I', 'CAN', 'JUMP.'], 'CAN', 'CAN = *PODE*', 4.85, 7.95),
        head(['CADA FRASE', '*MUDA O MUNDO.*'], 8.0, 9.55, 'slam'),
        sent(['IT', 'IS', 'UNDER', 'THE', 'SIGN.'], 'UNDER', 'UNDER = *EMBAIXO*', 8.0, 9.55, gloss_at=8.1),
        head(['ATÉ O CHEFE', '*OBEDECE.*'], 9.6, 11.15, 'slam'),
        end(11.2, 15.0),
    ]
    fx.flash(0.45, 0.22, WHITE, 0.4); fx.shake(0.45, 0.55, 34)
    fx.flash(4.8, 0.35, WHITE, 0.9); fx.shake(4.8, 0.5, 30)
    fx.flash(8.25, 0.2, WHITE, 0.45)
    fx.flash(10.4, 0.3, WHITE, 0.85); fx.shake(10.4, 0.6, 36)
    fx.flash(11.2, 0.35, WHITE, 0.8)

    def audio(mix, shots):
        shots_audio(mix, shots)
        mix.add('music', drone(4.8), 0.0, 1.0, fade=0.05)
        S(mix, 0.42, 'impact', 0.8); S(mix, 0.42, 'rumble', 0.5)
        S(mix, 2.5, 'heartbeat', 0.5)
        S(mix, 3.3, 'riser', 0.9)
        V(mix, 0.75, 'door', "YOU CAN'T JUMP.", 1.0)
        V(mix, 3.45, 'door', 'I CAN JUMP.', 1.0)
        m = music()
        mix.add('music', m[:int((15.0 - 4.8) * SR)], 4.8, 1.0, fade=0.004)
        S(mix, 4.8, 'impact', 0.75)
        S(mix, 10.4, 'impact', 0.9)
        S(mix, 11.2, 'impact', 0.9); S(mix, 11.2, 'goal', 0.9); S(mix, 11.35, 'shimmer', 0.6)
        end_bed(mix, 11.2, 15.0)

    return dict(dur=15.0, shots=sh, texts=tx, fx=fx, audio=audio)


CUTS = {
    'v30': ('nexy_anuncio_30s_9x16', 1080, 1920, 'v', cut30),
    'v30b': ('nexy_anuncio_30s_9x16_gancho_B', 1080, 1920, 'v', lambda l: cut30(l, 1)),
    'v30c': ('nexy_anuncio_30s_9x16_gancho_C', 1080, 1920, 'v', lambda l: cut30(l, 2)),
    'v15': ('nexy_anuncio_15s_9x16', 1080, 1920, 'v', cut15),
    'h30': ('nexy_anuncio_30s_16x9', 1920, 1080, 'h', cut30),
    'f30': ('nexy_anuncio_30s_4x5', 1080, 1350, 'f', cut30),
}

# as variações de gancho só trocam os primeiros 3,2 s: emendam no vídeo principal
VARIANT_OF = {'v30b': 'v30', 'v30c': 'v30'}
