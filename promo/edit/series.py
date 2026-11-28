"""Série "VOCÊ PASSARIA DESSA FASE?": um vídeo vertical de 30 s por fase, com a mesma fórmula.

 0,0–1,6  gancho: conflito + lacuna de curiosidade (texto já no 1º quadro, impacto)
 1,6–6,4  desafio: a cena congela, "RESPONDA ANTES DELA" 3·2·1 (efeito de geração), depois a resposta real no painel
 6,4–9,6  drop: a frase muda o mundo, a trilha explode (recompensa + competência: "eu entendi")
 9,6–22,4 escalada: cenas da fase no compasso (novidade, recompensa variável) e a prévia da próxima (laço aberto)
22,4–25,6 pedido de comentário em inglês (resposta fácil e pessoal = comentários = alcance)
25,6–30,0 cartão final: JOGUE GRÁTIS
"""
import numpy as np

from compose import CY, MAG, WHITE, Fx, Shot, fit, place, text_img
from edl import S, SX, SY, V, card, drone, end, end_bed, head, music, sent, shots_audio, zones, SR

P0 = lambda d: [(0, SX / 2, SY / 2, 0.86), (d, SX / 2, SY / 2, 0.9)]   # painel inteiro, empurrando devagar


def big(txt, t0, t1, color=CY):
    """Número da contagem, enorme, no meio da janela do jogo."""
    def draw(c, t, W, H, layout):
        z = zones(layout, W, H)
        im = text_img([txt], 'en', 230, color=WHITE, glow=color, shadow=0.8)
        place(c, im, W / 2, z['sent'][1] + 70, t, t0, t1, 'slam')     # no chão da cena: a pergunta fica à vista
    return dict(t0=t0, t1=t1, draw=draw)


def kw(spec):
    """Os parâmetros de câmera do corte (aceita J(...) direto ou dentro de cam=)."""
    c = spec.get('cam', {})
    return c['cam'] if isinstance(c.get('cam'), dict) else c


def tick(f):
    """Clique curto de relógio (40 ms)."""
    t = np.arange(int(0.05 * SR)) / SR
    a = (np.sin(2 * np.pi * f * t) * np.exp(-t * 90)).astype(np.float32)
    return np.stack([a, a], 1)


def video(hook, quiz, reveal, beats, comment, voices=(), hook_voice=None):
    """hook/quiz/reveal/beats: dicts com o corte; voices: [(t, quem, fala)]."""
    sh, tx, fx = [], [], Fx()
    # 1. gancho
    sh.append(Shot(0.0, 1.6, hook['clip'], hook['src'], **kw(hook)))
    tx.append(head(hook['text'], 0.0, 1.55, 'none'))
    fx.flash(0.12, 0.2, WHITE, 0.45); fx.shake(0.12, 0.45, 30)
    # 2. desafio: congela, conta, e a resposta real no painel
    qcam = quiz.get('cam') or dict(keys=P0(3.6))       # congela a cena ANTES do painel (sem entregar a resposta)
    sh.append(Shot(1.6, 3.6, quiz['clip'], quiz['freeze'], speed=0.0, **qcam))
    tx.append(head(quiz['text'], 1.6, 5.15))
    tx.append(head(['A RESPOSTA *DELA*:'], 5.2, 6.35, 'slam'))
    for i, n in enumerate('321'):
        tx.append(big(n, 2.8 + i * 0.8, 3.55 + i * 0.8, [CY, MAG, WHITE][i]))
    sh.append(Shot(5.2, 1.2, quiz['clip'], quiz['answer'], keys=P0(1.2)))
    # 3. drop: a frase muda o mundo
    sh.append(Shot(6.4, 3.2, reveal['clip'], reveal['src'], **kw(reveal)))
    tx.append(head(reveal['text'], 6.4, 9.55, 'slam'))
    tx.append(sent(*reveal['sent'], 6.45, 9.55, high=(6.4, 9.6) if reveal.get('high') else None))
    fx.flash(6.4, 0.35, WHITE, 0.9); fx.shake(6.4, 0.5, 30)
    # 4. escalada
    t = 9.6
    for b in beats:
        d = b.get('dur', 1.6)
        sh.append(Shot(t, d, b['clip'], b['src'], **kw(b)))
        if b.get('text'):
            tx.append(head(b['text'], t, t + b.get('tdur', d) - 0.05, 'slam' if b.get('slam') else 'pop'))
        if b.get('sent'):
            s0 = t + b.get('sent_at', 0)
            tx.append(sent(*b['sent'], s0, t + b.get('sdur', d) - 0.05, high=(s0, t + 9) if b.get('high') else None))
        if b.get('hit') is not None:
            fx.flash(t + b['hit'], 0.3, WHITE, 0.8); fx.shake(t + b['hit'], 0.5, 34)
        t += d
    assert abs(t - 22.4) < 0.01, 'a escalada tem de acabar em 22,4 s (%.2f)' % t
    # 5. pedido de comentário e 6. cartão final
    sh.append(Shot(22.4, 3.2, comment['clip'], comment['src'], **kw(comment), dim=0.66, audio=False))
    tx.append(card(comment['text'], 22.45, 25.55))
    sh.append(Shot(25.6, 4.4, 'world_map', 0.6, keys=[(0, 1400, SY / 2, 1.0), (4.4, 1600, SY / 2, 1.08)], dim=0.72, audio=False))
    tx.append(end(25.6, 30.0))
    fx.flash(22.4, 0.2, WHITE, 0.4); fx.flash(25.6, 0.35, WHITE, 0.8)

    def audio(mix, shots):
        shots_audio(mix, shots)
        mix.add('music', drone(6.4), 0.0, 1.0, fade=0.05)
        S(mix, 0.1, 'impact', 0.7)
        if quiz.get('voice'):                       # a porta faz a pergunta enquanto a contagem corre
            V(mix, 1.7, 'door', quiz['voice'], 1.0)
        for i in range(3):                          # tique-taque curto, por baixo da voz
            mix.add('fx', tick(1500 if i < 2 else 2000), 2.8 + i * 0.8, 0.35)
        S(mix, 4.9, 'riser', 0.8)
        m = music()
        mix.add('music', m[:int((30.0 - 6.4) * SR)], 6.4, 1.0, fade=0.004)
        S(mix, 6.4, 'impact', 0.6)
        for v in voices:
            V(mix, v[0], v[1], v[2], 0.95, part=v[3] if len(v) > 3 else None)
        S(mix, 22.4, 'wordAppear', 0.6)
        S(mix, 25.6, 'impact', 0.8); S(mix, 25.6, 'goal', 0.8); S(mix, 25.75, 'shimmer', 0.5)
        end_bed(mix, 25.6, 30.0)

    return dict(dur=30.0, shots=sh, texts=tx, fx=fx, audio=audio)


F = dict(cam='follow')
J = lambda lead=200, zoom=1.15, **k: dict(cam=dict(cam='follow', zoom=zoom, lead=lead, **k))
PANEL = lambda d=1.6: dict(cam=dict(keys=P0(d)))


def v_1_1(layout):
    return video(
        hook=dict(clip='hello_birth', src=0.0, cam=dict(cam='follow', zoom=1.35, yoff=-120, lead=150), text=['ESSA PORTA SÓ ABRE', 'COM *UMA PALAVRA*.']),
        quiz=dict(clip='hello_birth', freeze=0.9, answer=1.9, cam=dict(cam='follow', zoom=1.35, yoff=-150, lead=180), text=['QUAL É A PALAVRA?', 'PENSA RÁPIDO!']),
        reveal=dict(clip='hello_birth', src=6.2, cam=J(0, 1.3, yoff=-100), text=['HELLO!', '*E NASCEU UMA AMIGA.*'], sent=(['HELLO!'], 'HELLO!', 'HELLO = *OLÁ*')),
        beats=[
            dict(clip='one_key', src=2.3, **PANEL(), text=['WHAT IS THIS?', 'O QUE É ISSO?']),
            dict(clip='one_key', src=4.3, **J(250), text=['*É UMA CHAVE!*'], sent=(['IT', 'IS', 'A', 'KEY.'], 'IS', 'IT IS = *É*')),
            dict(clip='hello_birth', src=10.0, **J(0, 1.3, yoff=-100), text=['A ECHO FALA INGLÊS', '*COM VOCÊ.*']),
            dict(clip='palace_bridge', src=4.75, dur=0.8, cam=dict(keys=[(0, 1880, SY / 2, 1.0), (0.8, 1900, SY / 2, 1.08)], bright=1.35), text=['E ISSO É', '*SÓ O COMEÇO...*'], tdur=3.2),
            dict(clip='city_box', src=4.1, dur=0.8, cam=dict(keys=[(0, 1760, SY / 2, 1.0), (0.8, 1760, SY / 2, 1.06)])),
            dict(clip='fort_hook', src=8.9, dur=0.8, **J(240, 1.2)),
            dict(clip='pal_switch', src=6.0, dur=0.8, **J(0, 1.1)),
            dict(clip='sentinel', src=8.5, dur=0.8, **J(560, 1.0), text=['CHEFES, PODERES,', '*SEGREDOS.*'], tdur=3.2),
            dict(clip='fort_warden', src=7.6, dur=0.8, **J(500, 1.0)),
            dict(clip='pal_knights', src=7.2, dur=0.8, **J(150, 1.1)),
            dict(clip='sentinel', src=10.9, dur=0.8, **J(260, 1.1), hit=0.3),
            dict(clip='fort_warden', src=12.0, **J(200, 1.1), hit=0.6),
        ],
        comment=dict(clip='hello_birth', src=9.0, text=['COMENTA:', 'QUAL FOI SUA', '*1ª PALAVRA* EM INGLÊS?']),
        voices=[(6.1, 'door', 'HELLO!'), (7.6, 'echo', 'Hello! I am Echo.'), (10.25, 'door', 'IT IS A KEY.')],
    )


def v_1_2(layout):
    return video(
        hook=dict(clip='two_door1', src=0.0, cam=dict(cam='follow', zoom=1.3, yoff=-140, lead=200), text=['A PORTA PERGUNTOU:', '*WHO ARE YOU?*']),
                quiz=dict(clip='two_door1', freeze=0.9, answer=1.4, cam=dict(cam='follow', zoom=1.35, yoff=-150, lead=150), text=['VOCÊ SABERIA', '*RESPONDER?*'], voice='WHO ARE YOU?'),
        reveal=dict(clip='two_door1', src=3.6, cam=J(300, 1.15), text=['ELA DISSE', '*QUEM ELA É.*'], sent=(['I', 'AM', 'NEXY.'], 'NEXY.', 'I AM = *EU SOU*')),
        beats=[
            dict(clip='two_giants', src=2.3, **PANEL(), text=['GIGANTES', '*NO CAMINHO?*']),
            dict(clip='two_giants', src=5.0, dur=3.2, **J(300, 1.0, bright=1.4), text=['*ENCOLHE ELES.*'], sent=(['THEY', 'ARE', 'SMALL.'], 'SMALL.', 'SMALL = *PEQUENO*'), hit=0.1),
            dict(clip='palace_bridge', src=4.75, dur=0.8, cam=dict(keys=[(0, 1880, SY / 2, 1.0), (0.8, 1900, SY / 2, 1.08)], bright=1.35), text=['E DEPOIS', '*VEM MAIS...*'], tdur=3.2),
            dict(clip='pal_knights', src=7.0, dur=0.8, **J(150, 1.1)),
            dict(clip='city_box', src=4.1, dur=0.8, cam=dict(keys=[(0, 1760, SY / 2, 1.0), (0.8, 1760, SY / 2, 1.06)])),
            dict(clip='sentinel', src=10.9, dur=0.8, **J(260, 1.1), hit=0.3),
            dict(clip='city_laser', src=4.3, **J(500, 1.0)),
            dict(clip='fort_warden', src=11.6, **J(200, 1.1), hit=1.0),
            dict(clip='fort_hook', src=8.9, dur=1.6, **J(240, 1.2), text=['QUANTO MAIS INGLÊS,', '*MAIS PODER.*']),
        ],
        comment=dict(clip='two_door1', src=4.5, text=['COMENTA EM INGLÊS:', '*WHO ARE YOU?*']),
        voices=[(6.0, 'door', 'I AM NEXY.'), (10.85, 'door', 'THEY ARE SMALL.')],
    )


def v_palace(layout):
    return video(
        hook=dict(clip='palace_bridge', src=0.0, cam=dict(cam='follow', zoom=1.0, lead=500, bright=1.35), text=['A PONTE', '*SUMIU.*']),
                quiz=dict(clip='palace_bridge', freeze=0.9, answer=2.2, cam=dict(cam='follow', zoom=1.3, yoff=-150, lead=200, bright=1.35), text=['O QUE *ERA* AQUI?', 'RESPONDE NO PASSADO!'], voice='WHAT WAS HERE?'),
        reveal=dict(clip='palace_bridge', src=4.6, cam=dict(keys=[(0, 1880, SY / 2, 1.0), (3.2, 1950, SY / 2, 1.1)], bright=1.35), text=['*O PASSADO VOLTOU.*'],
                    sent=(['IT', 'WAS', 'A', 'BRIDGE.'], 'WAS', 'WAS = *ERA*'), high=True),
        beats=[
            dict(clip='pal_knights', src=2.3, **PANEL(), text=['ESTÁTUAS...', '*ERAM GRANDES?*']),
            dict(clip='pal_knights', src=4.3, dur=3.2, **J(350, 1.0, bright=1.35), text=['*VIRARAM ESCADA.*'], sent=(['THEY', 'WERE', 'BIG.'], 'WERE', 'WERE = *ERAM*'), high=True),
            dict(clip='pal_knights', src=7.0, **J(150, 1.15, bright=1.35)),
            dict(clip='pal_switch', src=2.0, **PANEL(), text=['ONTEM ELA *ERA* PEQUENA.', 'HOJE ELA É...']),
            dict(clip='pal_switch', src=5.0, dur=3.2, **J(0, 1.1, bright=1.25), text=['*FORTE.*'], sent=(['TODAY,', 'I', 'AM', 'STRONG.'], 'AM', 'I AM = *EU SOU*'), high=True, hit=0.4),
            dict(clip='city_box', src=4.1, cam=dict(keys=[(0, 1760, SY / 2, 1.0), (1.6, 1760, SY / 2, 1.08)]), text=['PRÓXIMA PARADA:', '*A CIDADE.*']),
        ],
        comment=dict(clip='pal_switch', src=9.0, text=['COMENTA EM INGLÊS:', 'COMO VOCÊ', '*ERA* ONTEM?']),
        voices=[(6.15, 'door', 'IT WAS A BRIDGE.'), (10.25, 'door', 'THEY WERE BIG.'), (18.0, 'door', 'Yesterday, I was small. Today, I am strong.', 'Today')],
    )


def v_1_3(layout):
    return video(
        hook=dict(clip='sentinel', src=1.6, cam=dict(cam='follow', zoom=1.0, lead=460), text=['ESSE CHEFE SÓ CAI', 'COM *UMA FRASE*.']),
        quiz=dict(clip='city_box', freeze=0.6, answer=1.6, text=['A CAIXA TEM QUE IR', 'PRA *EMBAIXO* DA PLACA.', 'COMO SE DIZ?'], voice='WHERE IS THE BOX?'),
        reveal=dict(clip='city_box', src=4.0, cam=dict(keys=[(0, 1760, SY / 2, 1.0), (3.2, 1700, SY / 2, 1.1)]), text=['*E ELA FOI.*'],
                    sent=(['IT', 'IS', 'UNDER', 'THE', 'SIGN.'], 'UNDER', 'UNDER = *EMBAIXO*')),
        beats=[
            dict(clip='city_laser', src=2.4, **PANEL(), text=['UM LASER', '*NO CAMINHO?*']),
            dict(clip='city_laser', src=4.3, dur=3.2, **J(500, 1.0), text=['*BLOQUEIA COM A CAIXA.*'], sent=(['THE', 'BOX', 'IS', 'IN FRONT OF', 'THE', 'LASER.'], 'IN FRONT OF', 'IN FRONT OF = *NA FRENTE*')),
            dict(clip='city_laser', src=6.0, **J(300, 1.1)),
            dict(clip='sentinel', src=6.6, dur=0.8, **PANEL(0.8), text=['E O CHEFE?'], tdur=1.6),
            dict(clip='sentinel', src=8.5, dur=0.8, **J(560, 1.0), sent=(['IT', 'IS', 'NEXT TO', 'THE', 'SHIELD.'], 'NEXT TO', 'NEXT TO = *AO LADO*'), sdur=4.0),
            dict(clip='sentinel', src=10.0, dur=3.2, **J(260, 1.1), text=['*O INGLÊS É A ARMA.*'], hit=1.2),
            dict(clip='fort_hook', src=1.1, **dict(cam=dict(keys=[(0, 1400, 1080, 1.5), (1.6, 1400, 1060, 1.6)])), text=['PRÓXIMA FASE:', '*AS PEDRAS FAZEM AS LEIS.*'], hit=0.25),
        ],
        comment=dict(clip='city_box', src=8.5, text=['COMENTA EM INGLÊS:', '*ONDE* VOCÊ ESTÁ', 'AGORA?']),
        voices=[(6.25, 'door', 'IT IS UNDER THE SIGN.'), (10.15, 'door', 'THE BOX IS IN FRONT OF THE LASER.'), (16.45, 'door', 'IT IS NEXT TO THE SHIELD.'), (19.6, 'story', 'The Sentinel is down.')],
    )


def v_fort(layout):
    return video(
        hook=dict(clip='fort_stones', src=0.0, cam=dict(cam='follow', zoom=1.0, lead=600), text=['AQUI, AS PEDRAS', '*FAZEM AS LEIS.*']),
        quiz=dict(clip='fort_stones', freeze=0.9, answer=1.4, cam=dict(cam='follow', zoom=1.35, yoff=-150, lead=150), text=['COMO FAZER ELAS', '*PARAREM DE CAIR?*'], voice='THE STONES CAN FALL.'),
        reveal=dict(clip='fort_stones', src=3.8, cam=J(400, 1.05), text=['*A LEI MUDOU.*'], sent=(['THE', 'STONES', "CAN'T", 'FALL.'], "CAN'T", "CAN'T = *NÃO PODEM*")),
        beats=[
            dict(clip='fort_stones', src=7.0, **J(300, 1.05)),
            dict(clip='fort_hook', src=7.6, dur=3.2, **J(240, 1.2, yoff=-60), text=["'VOCÊ NÃO PODE PULAR'?", '*ELA PODE.*'], sent=(['I', 'CAN', 'JUMP.'], 'CAN', 'CAN = *PODE*')),
            dict(clip='fort_warden', src=1.6, **J(500, 1.0), text=['O GUARDIÃO', '*VOA...*']),
            dict(clip='fort_warden', src=6.0, dur=0.8, **PANEL(0.8)),
            dict(clip='fort_warden', src=7.6, dur=2.4, **J(500, 1.0), text=['...*NÃO VOA MAIS.*'], sent=(['THE', 'WARDEN', "CAN'T", 'FLY.'], "CAN'T", "CAN'T = *NÃO PODE*"), hit=0.3),
            dict(clip='fort_warden', src=11.0, dur=3.2, **J(200, 1.1), text=['*O INGLÊS É A ARMA.*'], hit=1.6),
        ],
        comment=dict(clip='fort_hook', src=10.5, text=['COMENTA EM INGLÊS:', '*I CAN* ...', '(O QUE VOCÊ PODE?)']),
        voices=[(6.0, 'door', "THE STONES CAN'T FALL."), (11.3, 'door', 'I CAN JUMP.'), (16.45, 'door', "THE WARDEN CAN'T FLY.")],
    )


CUTS = {
    's1': ('serie_1_hello_world', 1080, 1920, 'v', v_1_1),
    's2': ('serie_2_who_are_you', 1080, 1920, 'v', v_1_2),
    's3': ('serie_3_to_be_palace', 1080, 1920, 'v', v_palace),
    's4': ('serie_4_where_is_it', 1080, 1920, 'v', v_1_3),
    's5': ('serie_5_o_forte', 1080, 1920, 'v', v_fort),
}
