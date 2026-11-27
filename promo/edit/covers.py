#!/usr/bin/env python3
"""Capas: a do Reels/TikTok (9:16, a mesma promessa do gancho) e a miniatura do YouTube (16:9)."""
import os

from PIL import Image, ImageDraw

from compose import CY, MAG, MAG_GLOW, OUT, SRC_H, SRC_W, Clip, Reader, fit, glow_layer, sentence_img, text_img


def grab(clip, t, cx, cy, zoom, aspect, size):
    r = Reader(Clip(clip), t)
    fr = r.get(r.start)
    r.close()
    h = SRC_H / zoom
    w = h * aspect
    if w > SRC_W:
        w, h = SRC_W, SRC_W / aspect
    cx = min(max(cx, w / 2), SRC_W - w / 2)
    cy = min(max(cy, h / 2), SRC_H - h / 2)
    x0, y0 = int(cx - w / 2), int(cy - h / 2)
    return Image.fromarray(fr[y0:y0 + int(h), x0:x0 + int(w)]).resize(size, Image.LANCZOS).convert('RGBA')


def shade(im, top=0.0, bottom=0.0, left=0.0):
    W, H = im.size
    a = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(a)
    for y in range(H):
        k = max(top * max(0, 1 - y / (H * 0.42)), bottom * max(0, (y - H * 0.55) / (H * 0.45)))
        d.line((0, y, W, y), fill=int(255 * min(1, k)))
    if left:
        b = Image.new('L', (W, H), 0)
        db = ImageDraw.Draw(b)
        for x in range(W):
            db.line((x, 0, x, H), fill=int(255 * left * max(0, 1 - x / (W * 0.62))))
        a = Image.fromarray(__import__('numpy').maximum(__import__('numpy').array(a), __import__('numpy').array(b)))
    blk = Image.new('RGBA', (W, H), (4, 2, 8, 255))
    blk.putalpha(a)
    im.alpha_composite(blk)
    return im


def main():
    os.makedirs(OUT, exist_ok=True)
    # 9:16: a Nexy diante da pedra, o texto do gancho em cima e a frase da pedra no meio
    v = Image.new('RGBA', (1080, 1920), (5, 4, 9, 255))
    g = grab('fort_hook', 2.0, 1400, 1080, 1.5, 1080 / 1350, (1080, 1350))
    v.alpha_composite(g, (0, 560))
    v = shade(v, top=0.0, bottom=0.6)
    fade = Image.new('RGBA', (1080, 260), (5, 4, 9, 0))
    fd = ImageDraw.Draw(fade)
    for y in range(260):
        fd.line((0, y, 1080, y), fill=(5, 4, 9, int(255 * (1 - y / 260) ** 1.5)))
    v.alpha_composite(fade, (0, 560))
    h1 = fit(lambda s: text_img(['O JOGO DISSE QUE', 'ELA *NÃO PODE PULAR.*'], 'head', s, gap=1.06), 104, 1000)
    v.alpha_composite(h1, ((1080 - h1.width) // 2, 300 - h1.height // 2 + 40))
    tag = text_img(['NEXY ENGLISH WORLD'], 'en', 44, track=6, glow=CY, shadow=0.6)
    v.alpha_composite(tag, ((1080 - tag.width) // 2, 1700))
    v.convert('RGB').save(os.path.join(OUT, 'capa_9x16.jpg'), quality=92)
    # 16:9: o texto à esquerda, a pedra e a Nexy à direita
    h = grab('fort_hook', 2.0, 1330, 1000, 1.7, 16 / 9, (1280, 720))
    h = shade(h, left=0.96)
    t1 = fit(lambda s: text_img(['ELA', '*NÃO PODE*', 'PULAR?'], 'head', s, gap=1.0, align='left'), 150, 600)
    h.alpha_composite(t1, (20, (720 - t1.height) // 2 - 40))
    s = fit(lambda z: sentence_img(['I', 'CAN', 'JUMP.'], z, 'CAN'), 44, 520)
    h.alpha_composite(s, (40, 720 - s.height - 40))
    h.convert('RGB').save(os.path.join(OUT, 'miniatura_16x9.jpg'), quality=92)
    print('ok')


if __name__ == '__main__':
    main()
