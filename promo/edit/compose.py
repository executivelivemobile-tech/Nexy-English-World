#!/usr/bin/env python3
"""Edição do anúncio do Nexy English World.

Lê as cenas gravadas do jogo (promo/raw: vídeo 3072x1728 + áudio dos efeitos + trajeto da Nexy), monta os cortes no
ritmo da trilha de chefe (150 BPM: 1 compasso = 1,6 s), recorta para o formato pedido seguindo a Nexy, escreve as
legendas no estilo do jogo, mistura música + efeitos + falas gravadas e exporta em promo/out/.

    python3 promo/edit/compose.py            # todos os formatos
    python3 promo/edit/compose.py v30 h30    # só alguns (v30, v15, h30, f30)
"""
import json
import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RAW = os.path.join(ROOT, 'promo', 'raw')
WORK = os.path.join(ROOT, 'promo', 'work')
OUT = os.path.join(ROOT, 'promo', 'out')
VOICE = os.path.join(ROOT, 'src', 'voice')
SRC_W, SRC_H = 3072, 1728            # as cenas foram gravadas a 3,2 px por unidade do jogo (960 x 540)
FPS = 30
SR = 48000
BAR = 1.6                            # 150 BPM
CTA_LINK = os.environ.get('CTA_LINK', 'LINK NA BIO')

# cores do jogo (src/00_head.html)
MAG = (217, 70, 239)
MAG_HI = (240, 171, 252)
MAG_GLOW = (232, 121, 249)
CY = (34, 211, 238)
CY_PART = (122, 216, 255)
WHITE = (255, 255, 255)


# ------------------------------------------------------------------------------------------------ fontes
def font(name, size, weight):
    f = ImageFont.truetype(os.path.join(ROOT, 'src', 'fonts', name + '.woff2'), size)
    try:
        f.set_variation_by_axes([weight])
    except Exception:
        pass
    return f


_FC = {}


def F(kind, size):
    key = (kind, size)
    if key not in _FC:
        _FC[key] = {'head': lambda: font('inter', size, 900), 'body': lambda: font('inter', size, 600),
                    'en': lambda: font('orbitron', size, 900), 'en7': lambda: font('orbitron', size, 700),
                    'mono': lambda: font('jetbrains-mono', size, 600)}[kind]()
    return _FC[key]


# ------------------------------------------------------------------------------------------------ texto
def parse_marks(line):
    """'O JOGO *NÃO PODE* PULAR' -> [('O JOGO ', 0), ('NÃO PODE', 1), (' PULAR', 0)]; ~x~ = ciano."""
    out, cur, mode = [], '', 0
    for ch in line:
        if ch in '*~':
            m = 1 if ch == '*' else 2
            if cur:
                out.append((cur, mode))
            cur = ''
            mode = 0 if mode == m else m
        else:
            cur += ch
    if cur:
        out.append((cur, mode))
    return out


def text_width(f, s, track=0):
    return f.getlength(s) + track * max(0, len(s) - 1) if track else f.getlength(s)


def draw_run(d, x, y, s, f, fill, track=0, stroke=0, stroke_fill=None):
    if not track:
        d.text((x, y), s, font=f, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)
        return x + f.getlength(s)
    for ch in s:
        d.text((x, y), ch, font=f, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)
        x += f.getlength(ch) + track
    return x


def glow_layer(img, radius, color, strength=1.0):
    a = img.split()[3].filter(ImageFilter.GaussianBlur(radius))
    if strength != 1.0:
        a = a.point(lambda v: min(255, int(v * strength)))
    g = Image.new('RGBA', img.size, color + (0,))
    g.putalpha(a)
    return g


_TC = {}


def text_img(lines, kind='head', size=86, color=WHITE, hl=MAG_GLOW, hl2=CY, track=0, gap=1.08, shadow=0.75,
             glow=None, stroke=0, align='center'):
    """Bloco de texto com destaques (*magenta*, ~ciano~), sombra e brilho; em cache."""
    key = (tuple(lines), kind, size, color, hl, hl2, track, gap, shadow, glow, stroke, align)
    if key in _TC:
        return _TC[key]
    f = F(kind, size)
    rows = [parse_marks(l) for l in lines]
    widths = [sum(text_width(f, s, track) + (track if i < len(r) - 1 else 0) for i, (s, _) in enumerate(r)) for r in rows]
    lh = int(size * gap)
    pad = int(size * 0.9)
    W = int(max(widths)) + pad * 2
    H = lh * len(lines) + pad * 2
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for i, r in enumerate(rows):
        x = pad + (W - 2 * pad - widths[i]) / 2 if align == 'center' else pad
        y = pad + i * lh
        for s, m in r:
            fill = hl if m == 1 else hl2 if m == 2 else color
            x = draw_run(d, x, y, s, f, fill + (255,), track, stroke, (0, 0, 0, 255)) + track
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    if shadow:
        sh = glow_layer(img, size * 0.16, (0, 0, 0), 1.6)
        sh = Image.eval(sh, lambda v: v)
        a = sh.split()[3].point(lambda v: int(v * shadow))
        sh.putalpha(a)
        out.alpha_composite(sh, (0, int(size * 0.06)))
    if glow:
        out.alpha_composite(glow_layer(img, size * 0.22, glow, 1.3))
    out.alpha_composite(img)
    bb = out.getbbox() or (0, 0, W, H)
    out = out.crop(bb)
    _TC[key] = out
    return out


def fit(make, size, maxw, minsize=20):
    """Renderiza com make(size) e diminui até caber em maxw."""
    im = make(size)
    while im.width > maxw and size > minsize:
        size = int(size * min(0.97, maxw / im.width * 1.02))
        im = make(size)
    return im


def sentence_img(tokens, size=64, pill_word=None, color=CY):
    """Frase em inglês como no jogo: Orbitron ciano com brilho; a palavra do jogador num casulo magenta."""
    key = ('sent', tuple(tokens), size, pill_word, color)
    if key in _TC:
        return _TC[key]
    f = F('en', size)
    track = int(size * 0.08)
    sp = size * 0.42
    parts = []
    for t in tokens:
        w = text_width(f, t, track)
        pw = w + size * 0.9 if t == pill_word else w
        parts.append((t, w, pw))
    total = sum(p[2] for p in parts) + sp * (len(parts) - 1)
    pad = int(size * 1.0)
    W, H = int(total) + pad * 2, int(size * 1.9) + pad * 2
    base = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(base)
    x, y = pad, pad + size * 0.35
    pills = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dp = ImageDraw.Draw(pills)
    for t, w, pw in parts:
        if t == pill_word:
            r = (x, y - size * 0.3, x + pw, y + size * 1.25)
            dp.rounded_rectangle(r, radius=size * 0.78, fill=(70, 12, 84, 235), outline=MAG + (255,), width=max(3, size // 14))
            draw_run(d, x + (pw - w) / 2, y, t, f, WHITE + (255,), track)
        else:
            draw_run(d, x, y, t, f, color + (255,), track)
        x += pw + sp
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sh = glow_layer(base, size * 0.2, (0, 0, 0), 1.4)
    out.alpha_composite(sh, (0, int(size * 0.05)))
    out.alpha_composite(glow_layer(pills, size * 0.35, MAG, 1.2))
    out.alpha_composite(pills)
    out.alpha_composite(glow_layer(base, size * 0.28, color, 1.1))
    out.alpha_composite(glow_layer(base, size * 0.08, color, 1.0))
    out.alpha_composite(base)
    out = out.crop(out.getbbox())
    _TC[key] = out
    return out


def ease_out(k):
    return 1 - (1 - k) ** 3


def back_out(k, s=1.7):
    k -= 1
    return k * k * ((s + 1) * k + s) + 1


def place(canvas, img, cx, cy, t, t0, t1, anim='pop', scale=1.0):
    """Desenha img centrada em (cx, cy) com entrada/saída animadas entre t0 e t1."""
    if t < t0 or t > t1:
        return
    k_in = 1.0 if anim == 'none' else min(1.0, (t - t0) / 0.22)
    k_out = min(1.0, (t1 - t) / 0.14)
    a = min(ease_out(k_in), k_out)
    s = scale
    dy = 0
    if anim == 'pop':
        s *= 0.86 + 0.14 * back_out(min(1.0, (t - t0) / 0.28))
    elif anim == 'slam':
        s *= 1.0 + 0.5 * (1 - ease_out(min(1.0, (t - t0) / 0.18)))
    elif anim == 'rise':
        dy = 40 * (1 - ease_out(k_in))
    if a <= 0.01:
        return
    im = img
    if abs(s - 1.0) > 0.003:
        im = img.resize((max(1, int(img.width * s)), max(1, int(img.height * s))), Image.BILINEAR)
    if a < 0.999:
        im = im.copy()
        im.putalpha(im.split()[3].point(lambda v: int(v * a)))
    canvas.alpha_composite(im, (int(cx - im.width / 2), int(cy - im.height / 2 + dy)))


# ------------------------------------------------------------------------------------------------ vídeo de origem
class Clip:
    def __init__(self, name):
        self.name = name
        self.path = os.path.join(RAW, name + '.mp4')
        with open(os.path.join(RAW, name + '.json')) as fh:
            self.meta = json.load(fh)
        tr = self.meta['track']
        xs = np.array([p['x'] for p in tr], float)
        ys = np.array([p['y'] for p in tr], float)
        # trajeto suavizado (média móvel larga): a câmera vertical segue a Nexy sem tremer
        k = 19
        ker = np.ones(k) / k
        self.tx = np.convolve(np.pad(xs, k // 2, mode='edge'), ker, mode='valid')
        self.ty = np.convolve(np.pad(ys, k // 2, mode='edge'), ker, mode='valid')

    def track(self, fi):
        fi = int(min(max(fi, 0), len(self.tx) - 1))
        return self.tx[fi], self.ty[fi]


class Reader:
    """Lê quadros em sequência a partir de um instante (um processo do ffmpeg por corte)."""

    def __init__(self, clip, t_in):
        self.clip = clip
        self.start = int(round(t_in * FPS))
        self.p = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', '%.4f' % (self.start / FPS), '-i', clip.path,
                                   '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, bufsize=SRC_W * SRC_H * 3 * 2)
        self.cur = self.start - 1
        self.frame = None

    def get(self, fi):
        n = SRC_W * SRC_H * 3
        while self.cur < fi:
            buf = self.p.stdout.read(n)
            if len(buf) < n:
                break
            self.frame = np.frombuffer(buf, np.uint8).reshape(SRC_H, SRC_W, 3)
            self.cur += 1
        return self.frame

    def close(self):
        try:
            self.p.stdout.close()
            self.p.kill()
        except Exception:
            pass


# ------------------------------------------------------------------------------------------------ a montagem
class Shot:
    """Um corte. src = (cena, início em s); cam: 'follow' (segue a Nexy) ou (cx, cy) fixo em px de origem;
    zoom: 1 = altura inteira; keys: [(t, cx, cy, zoom)] para movimentos; speed 0 = quadro congelado."""

    def __init__(self, t, dur, clip, src, cam='follow', zoom=1.0, zoom_h=1.0, keys=None, speed=1.0, dim=0.0,
                 audio=True, gain=1.0, cy=None, lead=0.0, yoff=0.0, stem=None, bright=1.0):
        self.t, self.dur, self.clip, self.src = t, dur, clip, src
        self.cam, self.zoom, self.zoom_h, self.keys = cam, zoom, zoom_h, keys
        self.speed, self.dim, self.audio, self.gain, self.cy, self.lead = speed, dim, audio, gain, cy, lead
        self.yoff, self.stem, self.bright = yoff, stem, bright


def lerp(a, b, k):
    return a + (b - a) * k


def smoothstep(k):
    k = min(1.0, max(0.0, k))
    return k * k * (3 - 2 * k)


def cam_at(shot, clip, fi, tr, aspect, vertical):
    zoom = shot.zoom if vertical else shot.zoom_h
    if shot.keys:
        ks = shot.keys
        if tr <= ks[0][0]:
            _, cx, cy, z = ks[0]
        elif tr >= ks[-1][0]:
            _, cx, cy, z = ks[-1]
        else:
            for a, b in zip(ks, ks[1:]):
                if a[0] <= tr <= b[0]:
                    k = smoothstep((tr - a[0]) / (b[0] - a[0]))
                    cx, cy, z = lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)
                    break
        zoom = z if vertical else 1 + (z - 1) * 0.5
    elif shot.cam == 'follow':
        cx, cy = clip.track(fi)
        cx += shot.lead
        cy = shot.cy if shot.cy is not None else cy + shot.yoff
    else:
        cx, cy = shot.cam
    h = SRC_H / zoom
    w = h * aspect
    if w > SRC_W:
        w = SRC_W
        h = w / aspect
    cx = min(max(cx, w / 2), SRC_W - w / 2)
    cy = min(max(cy, min(h, SRC_H) / 2), SRC_H - min(h, SRC_H) / 2)
    return cx, cy, w, h


class Fx:
    def __init__(self):
        self.flashes, self.shakes = [], []

    def flash(self, t, dur=0.25, color=WHITE, a=0.85):
        self.flashes.append((t, dur, color, a))

    def shake(self, t, dur=0.35, amp=26):
        self.shakes.append((t, dur, amp))

    def offset(self, t):
        dx = dy = 0.0
        for t0, dur, amp in self.shakes:
            if t0 <= t <= t0 + dur:
                k = 1 - (t - t0) / dur
                dx += amp * k * math.sin(t * 91.0)
                dy += amp * k * math.cos(t * 73.0)
        return dx, dy

    def flash_at(self, t):
        for t0, dur, color, a in self.flashes:
            if t0 <= t <= t0 + dur:
                return color, a * (1 - (t - t0) / dur) ** 2
        return None


# ------------------------------------------------------------------------------------------------ cartão final
def logo_img(h):
    p = os.path.join(WORK, 'logo.png')
    if not os.path.exists(p):
        return None
    im = Image.open(p).convert('RGBA')
    im = im.crop(im.getbbox())
    return im.resize((int(im.width * h / im.height), h), Image.LANCZOS)


def nexy_img(h):
    p = os.path.join(WORK, 'nexy_hero.png')
    if not os.path.exists(p):
        return None
    im = Image.open(p).convert('RGBA')
    im = im.crop(im.getbbox())
    return im.resize((int(im.width * h / im.height), h), Image.LANCZOS)


def endcard(W, H, t, t0, vertical, link=None):
    """O título do jogo como na tela inicial, a Nexy, o botão JOGUE GRÁTIS e o link."""
    c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    u = min(W, H) / 1080
    k = t - t0
    cx = W / 2
    feed = vertical and H / W < 1.5           # 4:5 (feed do Instagram/Facebook): mesma ordem, mais compacta
    if feed:
        y_title, y_btn, y_sub, y_link, nexy_h, y_nexy = H * 0.26, H * 0.75, H * 0.845, H * 0.905, int(H * 0.25), H * 0.525
        u *= 0.86
    elif vertical:
        y_title, y_btn, y_sub, y_link, nexy_h, y_nexy = H * 0.24, H * 0.70, H * 0.785, H * 0.83, int(560 * u), H * 0.50
    else:
        y_title, y_btn, y_sub, y_link, nexy_h, y_nexy = H * 0.30, H * 0.66, H * 0.80, H * 0.88, int(500 * u), H * 0.52
    t1 = t0 + 99
    nx = nexy_img(nexy_h)
    if vertical:
        place(c, text_img(['NEXY'], 'en', int(150 * u), track=int(14 * u), glow=CY, shadow=0.5), cx, y_title - 120 * u, k + t0, t0, t1, 'slam')
        place(c, text_img(['ENGLISH'], 'en', int(104 * u), track=int(8 * u), glow=CY, shadow=0.5), cx, y_title + 30 * u, k + t0, t0 + 0.08, t1, 'slam')
        place(c, text_img(['W O R L D'], 'en7', int(54 * u), color=(130, 160, 255), glow=MAG, shadow=0.4), cx, y_title + 140 * u, k + t0, t0 + 0.2, t1, 'pop')
        if nx:
            place(c, nx, cx, y_nexy + 6 * math.sin(k * 2.4) * u, k + t0, t0 + 0.25, t1, 'rise')
    else:
        place(c, text_img(['NEXY ENGLISH'], 'en', int(118 * u), track=int(10 * u), glow=CY, shadow=0.5), cx, y_title, k + t0, t0, t1, 'slam')
        place(c, text_img(['W O R L D'], 'en7', int(50 * u), color=(130, 160, 255), glow=MAG, shadow=0.4), cx, y_title + 110 * u, k + t0, t0 + 0.2, t1, 'pop')
        if nx:
            place(c, nx, W * 0.14, H * 0.6 + 6 * math.sin(k * 2.4) * u, k + t0, t0 + 0.25, t1, 'rise')
    # o botão: casulo magenta pulsando
    bw, bh = int(640 * u), int(132 * u)
    btn = Image.new('RGBA', (bw + 160, bh + 160), (0, 0, 0, 0))
    d = ImageDraw.Draw(btn)
    pulse = 0.5 + 0.5 * math.sin(k * 5.0)
    d.rounded_rectangle((80, 80, 80 + bw, 80 + bh), radius=bh // 2, fill=(196, 40, 214, 255))
    gl = glow_layer(btn, 26 + 14 * pulse, MAG_GLOW, 1.0 + 0.5 * pulse)
    b2 = Image.new('RGBA', btn.size, (0, 0, 0, 0))
    b2.alpha_composite(gl)
    b2.alpha_composite(btn)
    hi = Image.new('RGBA', btn.size, (0, 0, 0, 0))
    ImageDraw.Draw(hi).rounded_rectangle((86, 84, 74 + bw, 80 + bh * 0.52), radius=bh // 2, fill=(255, 255, 255, 40))
    b2.alpha_composite(hi)
    lab = text_img(['JOGUE GRÁTIS'], 'head', int(62 * u), shadow=0.0)
    b2.alpha_composite(lab, (int(80 + (bw - lab.width) / 2), int(80 + (bh - lab.height) / 2)))
    place(c, b2, cx, y_btn, k + t0, t0 + 0.45, t1, 'pop', scale=1.0 + 0.025 * pulse)
    place(c, text_img(['CELULAR E PC  •  SEM INSTALAR  •  SEM CADASTRO'], 'body', int(34 * u), color=(225, 225, 235), shadow=0.6),
          cx, y_sub, k + t0, t0 + 0.7, t1, 'rise')
    place(c, text_img(['~' + (link or CTA_LINK) + '~'], 'en7', int(40 * u), hl2=CY, track=int(4 * u), glow=CY, shadow=0.5),
          cx, y_link, k + t0, t0 + 0.85, t1, 'rise')
    return c


# ------------------------------------------------------------------------------------------------ áudio
def read_wav(path):
    import wave
    with wave.open(path) as w:
        n, ch, sr = w.getnframes(), w.getnchannels(), w.getframerate()
        a = np.frombuffer(w.readframes(n), np.int16).astype(np.float32) / 32768
    a = a.reshape(-1, ch)
    if ch == 1:
        a = np.repeat(a, 2, axis=1)
    if sr != SR:
        raise ValueError('taxa inesperada em ' + path)
    return a


def read_mp3(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
                         stdout=subprocess.PIPE, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


_IR = None


def reverb(a, wet):
    """Reverb de sala (ruído com queda de 1,4 s), por FFT. Curto de propósito: cauda longa embolava as falas."""
    global _IR
    if _IR is None:
        rng = np.random.default_rng(7)
        n = int(SR * 1.4)
        env = (1 - np.arange(n) / n) ** 3.5
        _IR = np.stack([rng.uniform(-1, 1, n) * env, rng.uniform(-1, 1, n) * env], 1).astype(np.float32)
        _IR /= np.sqrt((_IR ** 2).sum(0, keepdims=True))
    n = len(a) + len(_IR)
    m = 1 << (n - 1).bit_length()
    out = np.zeros((n, 2), np.float32)
    for c in range(2):
        out[:, c] = np.fft.irfft(np.fft.rfft(a[:, c], m) * np.fft.rfft(_IR[:, c], m), m)[:n]
    dry = np.zeros_like(out)
    dry[:len(a)] = a
    return dry + out * wet


_VOICES = None


def voice(who, text, part=None):
    """A fala gravada; part = só a partir desse trecho do texto (cortado na fronteira da palavra)."""
    global _VOICES
    if _VOICES is None:
        with open(os.path.join(VOICE, 'manifest.json')) as fh:
            m = json.load(fh)
        _VOICES = m.get('clips', m)
    import re
    k = who + ':' + re.sub(r"[^a-z0-9']+", ' ', text.lower()).strip()
    e = _VOICES.get(k)
    if not e:
        raise KeyError('fala sem gravação: ' + k)
    a = read_mp3(os.path.join(VOICE, e['file']))
    if part:
        ci = e['text'].lower().index(part.lower())
        t0 = next(t for c, t in e['b'] if c >= ci)
        a = a[max(0, int((t0 - 0.04) * SR)):]
        f = int(0.01 * SR)
        a[:f] *= np.linspace(0, 1, f, dtype=np.float32)[:, None]
    return a


_SFX = None


def sfx(name):
    global _SFX
    if _SFX is None:
        with open(os.path.join(WORK, 'sfx', 'all.json')) as fh:
            meta = json.load(fh)
        allw = read_wav(os.path.join(WORK, 'sfx', 'all.wav'))
        _SFX = {}
        for i, (n, at) in enumerate(meta['at']):
            s = int((0.5 + i * meta['gap']) * SR)
            _SFX[n] = allw[s:s + int(meta['gap'] * SR)].copy()
    a = _SFX[name]
    nz = np.nonzero(np.abs(a).max(1) > 1e-4)[0]
    return a[:nz[-1] + 1] if len(nz) else a


class Mix:
    def __init__(self, dur):
        self.n = int(dur * SR) + SR
        self.music = np.zeros((self.n, 2), np.float32)
        self.fx = np.zeros((self.n, 2), np.float32)
        self.vo = np.zeros((self.n, 2), np.float32)
        self.lines = []      # falas: entram por fila no render, uma de cada vez

    def say(self, t, a, dry, label, gain=1.0):
        self.lines.append((t, a, dry, label, gain))

    def add(self, bus, a, t, gain=1.0, fade=0.006, fade_out=None):
        s = int(t * SR)
        if s >= self.n:
            return
        a = a[:max(0, self.n - s)].copy()
        if s < 0:
            a = a[-s:]
            s = 0
        f = min(int(fade * SR), len(a) // 2)
        if f > 0:
            a[:f] *= np.linspace(0, 1, f, dtype=np.float32)[:, None]
        g = min(int((fade if fade_out is None else fade_out) * SR), len(a) // 2)
        if g > 0:
            a[-g:] *= np.linspace(1, 0, g, dtype=np.float32)[:, None]
        getattr(self, bus)[s:s + len(a)] += a * gain

    def schedule(self, end):
        """Fila de diálogo: uma fala nunca começa antes da anterior terminar (+0,15 s). Se atrasaria mais de 0,5 s, sai."""
        last, log = -1.0, []
        for t, a, dry, label, gain in sorted(self.lines, key=lambda x: x[0]):
            start = max(t, last + 0.15)
            if start - t > 0.5 or start + dry > end - 0.1:
                log.append('  FORA  %5.2f %s' % (t, label))
                continue
            self.add('vo', a, start, gain, fade=0.004, fade_out=0.05)
            last = start + dry
            log.append('  %5.2f-%5.2f %s%s' % (start, last, label, '' if start == t else ' (atrasou %.2f)' % (start - t)))
        return log

    def render(self, path, end):
        self.log = self.schedule(end)
        # a música abaixa quando alguém fala (sidechain pela envoltória das vozes)
        env = np.abs(self.vo).max(1)
        k = int(SR * 0.08)
        env = np.convolve(env, np.ones(k) / k, mode='same')
        duck = 1 - 0.5 * np.clip(env / 0.05, 0, 1)
        duck = np.convolve(duck, np.ones(k) / k, mode='same')[:, None]
        mix = self.music * duck + self.fx + self.vo
        mix = mix[:int(end * SR)]
        peak = float(np.abs(mix).max()) or 1.0
        if peak > 0.95:
            mix = mix * (0.95 / peak)     # sem saturar: o volume final vem do loudnorm
        import wave
        with wave.open(path, 'wb') as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())


# ------------------------------------------------------------------------------------------------ render
def render(name, edl, W, H, layout):
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(WORK, exist_ok=True)
    dur = edl['dur']
    shots, texts, fx = edl['shots'], edl['texts'], edl['fx']
    clips = {}
    vertical = layout == 'v'
    if vertical:
        band_w, band_h, band_y = W, int(W * 1.25), int(H * 0.195)
    elif layout == 'f':
        band_w, band_h, band_y = W, H, 0
    else:
        band_w, band_h, band_y = W, H, 0
    aspect = band_w / band_h
    tmp = os.path.join(WORK, name + '.video.mp4')
    enc = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % (W, H),
                            '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17',
                            '-pix_fmt', 'yuv420p', '-movflags', '+faststart', tmp], stdin=subprocess.PIPE)
    readers = {}
    vign = None
    part = float(os.environ.get('PART', 0) or 0)       # só o começo (as variações de gancho)
    nframes = int(round((part or dur) * FPS))
    stills = [float(x) for x in os.environ.get('STILLS', '').split(',') if x]
    frames = [int(round(x * FPS)) for x in stills] if stills else range(nframes)
    if stills:
        enc.stdin.close(); enc.wait(); enc = None
    for i in frames:
        t = i / FPS
        canvas = Image.new('RGBA', (W, H), (5, 4, 9, 255))
        shot = next((s for s in shots if s.t <= t < s.t + s.dur), None)
        if shot and shot.clip:
            if shot.clip not in clips:
                clips[shot.clip] = Clip(shot.clip)
            clip = clips[shot.clip]
            if id(shot) not in readers:
                for r in readers.values():
                    r.close()
                readers.clear()
                readers[id(shot)] = Reader(clip, shot.src)
            rd = readers[id(shot)]
            tr = t - shot.t
            fi = rd.start + int(round(tr * FPS * shot.speed))
            frame = rd.get(fi)
            if frame is not None:
                cx, cy, w, h = cam_at(shot, clip, fi, tr, aspect, vertical or layout == 'f')
                dx, dy = fx.offset(t)
                cx = min(max(cx + dx * w / band_w, w / 2), SRC_W - w / 2)
                cy = min(max(cy + dy * h / band_h, min(h, SRC_H) / 2), SRC_H - min(h, SRC_H) / 2)
                # zoom < 1 (painéis largos): a altura inteira, mais larga que a janela; sobra fundo em cima e embaixo
                hh = min(h, SRC_H)
                x0, y0 = int(cx - w / 2), int(cy - hh / 2)
                crop = frame[y0:y0 + int(hh), x0:x0 + int(w)]
                if shot.bright != 1.0:
                    # cena escura (o palácio): levanta os meios-tons sem estourar o neon
                    lut = (np.clip((np.arange(256) / 255.0) ** (1 / shot.bright), 0, 1) * 255).astype(np.uint8)
                    crop = lut[crop]
                sub = Image.fromarray(crop)
                bh_px = band_h if h <= SRC_H + 0.5 else int(round(band_w * hh / w))
                band = sub.resize((band_w, bh_px), Image.LANCZOS if w > band_w * 1.15 else Image.BICUBIC, reducing_gap=2.5)
                band_off = (band_h - bh_px) // 2
                if vertical:
                    # fundo: a mesma cena, larga, desfocada e escura (preenche a tela inteira)
                    bh = SRC_H
                    bw = int(bh * W / H)
                    bx = int(min(max(cx - bw / 2, 0), SRC_W - bw))
                    small = Image.fromarray(frame[0:bh:8, bx:bx + bw:8]).filter(ImageFilter.GaussianBlur(5))
                    bg = small.resize((W, H), Image.BILINEAR)
                    bg = Image.blend(bg, Image.new('RGB', (W, H), (4, 2, 8)), 0.62)
                    canvas.paste(bg, (0, 0))
                    canvas.paste(band, (0, band_y + band_off))
                    # bordas da janela do jogo: um fio de luz ciano e uma sombra
                    d = ImageDraw.Draw(canvas)
                    d.line((0, band_y - 1, W, band_y - 1), fill=CY + (120,), width=3)
                    d.line((0, band_y + band_h, W, band_y + band_h), fill=MAG + (120,), width=3)
                else:
                    canvas.paste(band, (0, band_off))
                if shot.dim:
                    canvas.alpha_composite(Image.new('RGBA', (W, H), (0, 0, 0, int(255 * shot.dim))))
        # vinheta leve no 16:9 e no 4:5 (as legendas ficam legíveis em cima do jogo)
        if not vertical:
            if vign is None:
                g = np.zeros((H, W), np.float32)
                yy = np.linspace(-1, 1, H)[:, None]
                g = np.clip((np.abs(yy) - 0.35) / 0.65, 0, 1) ** 1.6 * 0.62
                vign = Image.fromarray((np.broadcast_to(g, (H, W)) * 255).astype(np.uint8))
                vign = Image.merge('RGBA', [Image.new('L', (W, H), 0)] * 3 + [vign])
            canvas.alpha_composite(vign)
        for tx in texts:
            if tx['t0'] <= t <= tx['t1']:
                tx['draw'](canvas, t, W, H, layout)
        fl = fx.flash_at(t)
        if fl:
            color, a = fl
            canvas.alpha_composite(Image.new('RGBA', (W, H), color + (int(255 * a),)))
        if enc is None:
            canvas.convert('RGB').save(os.path.join(WORK, '%s_%05.2f.jpg' % (name, t)), quality=88)
            for r in readers.values():
                r.close()
            readers.clear()
            continue
        enc.stdin.write(canvas.convert('RGB').tobytes())
        if i % 60 == 0:
            print('  %s %5.1f s' % (name, t), flush=True)
    for r in readers.values():
        r.close()
    if enc is None:
        return None
    enc.stdin.close()
    enc.wait()
    if part:
        return tmp
    return mux(name, edl, tmp)


def mux(name, edl, tmp):
    """Mistura o áudio e junta com o vídeo já renderizado (dá para refazer só o som: --audio)."""
    dur = edl['dur']
    mix = Mix(dur)
    edl['audio'](mix, edl['shots'])
    wav = os.path.join(WORK, name + '.wav')
    mix.render(wav, dur)
    print('falas de', name); print('\n'.join(mix.log))
    out = os.path.join(OUT, name + '.mp4')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', tmp, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
                    '-af', 'loudnorm=I=-14:TP=-1.0:LRA=9', '-ar', str(SR), '-c:a', 'aac', '-b:a', '192k', '-shortest',
                    '-movflags', '+faststart', out], check=True)
    print('ok', out)
    return out


def variant(base, name, edl, W, H, layout, split):
    """Outro gancho: renderiza só os primeiros `split` segundos e emenda no vídeo principal (mesmo áudio)."""
    os.environ['PART'] = str(split)
    part = render(name, edl, W, H, layout)
    os.environ.pop('PART')
    out = os.path.join(OUT, name + '.mp4')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', part, '-i', base, '-filter_complex',
                    '[0:v]trim=0:%.3f,setpts=PTS-STARTPTS[a];[1:v]trim=start=%.3f,setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1:a=0[v]' % (split, split),
                    '-map', '[v]', '-map', '1:a', '-c:a', 'copy', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17',
                    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], check=True)
    print('ok', out)


if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(__file__))
    import edl as EDL
    import series
    EDL.CUTS.update(series.CUTS)
    want = sys.argv[1:] or list(EDL.CUTS.keys())
    audio_only = '--audio' in want
    want = [w for w in want if w != '--audio'] or list(EDL.CUTS.keys())
    for k in want:
        name, W, H, layout, build = EDL.CUTS[k]
        if audio_only:
            if k not in EDL.VARIANT_OF:
                mux(name, build(layout), os.path.join(WORK, name + '.video.mp4'))
            continue
        base = EDL.VARIANT_OF.get(k)
        if base and os.path.exists(os.path.join(OUT, EDL.CUTS[base][0] + '.mp4')):
            variant(os.path.join(OUT, EDL.CUTS[base][0] + '.mp4'), name, build(layout), W, H, layout, 3.2)
        else:
            render(name, build(layout), W, H, layout)
