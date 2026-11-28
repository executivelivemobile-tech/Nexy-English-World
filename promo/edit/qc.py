"""Verificador da edição: legenda que passa para outra cena, títulos ao mesmo tempo, texto curto, voz x legenda."""
import re
import sys

import edl
import series
from compose import Mix

edl.CUTS.update(series.CUTS)
norm = lambda x: re.sub(r"[^a-z' ]", '', x.lower().replace('’', "'")).split()


def check(k):
    name, W, H, layout, build = edl.CUTS[k]
    e = build(layout)
    shots, texts, out = e['shots'], e['texts'], []
    scene = lambda t: next(((s.clip, round(s.src - s.t, 2)) for s in shots if s.t <= t < s.t + s.dur), None)
    for x in texts:
        if x.get('kind') not in ('head', 'sent', 'card'):
            continue
        if x['t1'] - x['t0'] < 0.9:
            out.append('curto  %5.2f-%5.2f %s' % (x['t0'], x['t1'], x['what']))
        if x['kind'] == 'sent':
            cuts = [s for s in shots if s.t < x['t1'] - 0.02 and s.t + s.dur > x['t0'] + 0.02]
            if len({s.clip for s in cuts}) > 1:
                out.append('vaza   %5.2f-%5.2f %s → %s' % (x['t0'], x['t1'], x['what'], ','.join(s.clip for s in cuts)))
    hs = [x for x in texts if x.get('kind') in ('head', 'card')]
    for i, a in enumerate(hs):
        for b in hs[i + 1:]:
            if a['t0'] < b['t1'] - 0.05 and b['t0'] < a['t1'] - 0.05:
                out.append('junto  %s | %s' % (a['what'], b['what']))
    m = Mix(e['dur'])
    e['audio'](m, shots)
    for t, a, dry, label, g in m.lines:
        words = norm(label.split(':', 1)[1])
        hit = [x for x in texts if x.get('kind') == 'sent' and x['t0'] - 1.2 <= t <= x['t1'] and norm(x['what'])[-2:] == words[-2:]]
        if not hit and len(words) > 2:
            out.append('voz    %5.2f %s (sem legenda igual na tela)' % (t, label))
    return name, out


for k in (sys.argv[1:] or list(edl.CUTS)):
    n, o = check(k)
    print(n, 'OK' if not o else '')
    for line in o:
        print('   ', line)
