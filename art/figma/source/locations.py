from ink import *
import os, re
W, H = 1600, 900
L = {}
def loc(i, name):
    def add(f): L[i] = (name, f); return f
    return add
def layer(n, *p): return (n, ''.join(p))

# ---- furniture and fittings ----
def room(wall, floor, y=600, skirt=None):
    return flat(0, 0, W, y, wall) + flat(0, y, W, H - y, floor) + rect(-10, y - 22, W + 20, 22, skirt or shade(wall, .75), sw=4)
def boards(y, col, n=7): return ''.join(line(f'M{800+(i-n/2)*150:.0f} {y}L{800+(i-n/2)*420:.0f} 900', 3, shade(col, .8)) for i in range(n + 1))
def glow(x, y, r, o=.5): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#glow)" opacity="{o}"/>'
def window(x, y, w, h, sky, frame='#e0d3b8', panes=(2, 2), extra=''):
    o = rect(x, y, w, h, frame) + rect(x + 14, y + 14, w - 28, h - 28, sky, sw=3) + extra
    for i in range(1, panes[0]): o += rect(x + w * i / panes[0] - 6, y + 14, 12, h - 28, frame, sw=3)
    for i in range(1, panes[1]): o += rect(x + 14, y + h * i / panes[1] - 6, w - 28, 12, frame, sw=3)
    return o + rect(x - 14, y + h, w + 28, 18, frame)
def table(x, y, w, d, top='#9a6d49', legs=170, cloth=None):
    s = d * .6; c = cloth or top
    return (''.join(rect(a, y + d, 20, legs, shade(top, .65)) for a in (x + 20, x + w - 40)) + path(f'M{x+s:.0f} {y}H{x+w-s:.0f}L{x+w} {y+d}H{x}Z', c) + rect(x, y + d, w, 22 if not cloth else 46, shade(c, .82)))
def chair(x, y, s=1, col='#8a6242', back=True):
    o = rect(0, 0, 14, 120, col) + rect(86, 0, 14, 120, col) + (rect(4, -10, 92, 22, col, 5) + rect(10, 34, 80, 16, col, 4) if back else '')
    o += path('M-6 112H106L118 140H-18Z', shade(col, 1.15)) + rect(-14, 140, 14, 110, shade(col, .8)) + rect(100, 140, 14, 110, shade(col, .8))
    return f'<g transform="translate({x} {y}) scale({s})">{o}</g>'
def setboard(x, y, w=200, clock=True, few=False):
    """A chess board lying on a table, seen from the front, with pieces."""
    d = w * .24; k = w / 200
    o = path(f'M{x-w*.44:.0f} {y-d:.0f}H{x+w*.44:.0f}L{x+w*.52:.0f} {y}H{x-w*.52:.0f}Z', '#e3cfa8', w=3)
    for r_ in range(4):
        for c in range(8):
            if (r_ + c) % 2: 
                f = lambda u, v: (x + (u / 8 - .5) * w * (.88 + .16 * v), y - d + d * v)
                a, b_, c_, e = f(c, r_/4), f(c+1, r_/4), f(c+1, (r_+1)/4), f(c, (r_+1)/4)
                o += path('M' + 'L'.join(f'{p[0]:.0f} {p[1]:.0f}' for p in (a, b_, c_, e)) + 'Z', '#a97c55', None)
    back = 'rnbqkbnr'; 
    if few: o += piece('k', x - 40*k, y - 24*k, .8*k) + piece('p', x + 6*k, y - 12*k, .8*k) + piece('k', x + 48*k, y - 28*k, .8*k, False)
    else:
        for i, p in enumerate(back): o += piece(p, x + (i - 3.5) * w * .108, y - d + 6*k, .62*k, False)
        for i, p in enumerate(back): o += piece(p, x + (i - 3.5) * w * .122, y - 4*k, .74*k)
    if clock: o += rect(x + w*.6, y - 40*k, 62*k, 34*k, '#6b4b33', 5, sw=3) + oval(x + w*.6 + 17*k, y - 23*k, 11*k, 11*k, '#f5f1e8', sw=2.5) + oval(x + w*.6 + 45*k, y - 23*k, 11*k, 11*k, '#f5f1e8', sw=2.5) + rect(x + w*.6 + 10*k, y - 47*k, 12*k, 8*k, '#a63f35', 2, sw=2)
    return o
def lampshade(x, y, col='#b9793a', w=120): return line(f'M{x} 0V{y}', 5) + path(f'M{x-w*.3:.0f} {y}h{w*.6:.0f}l{w*.25:.0f} 62h-{w*1.1:.0f}z', col) + flat(x - 16, y + 60, 32, 12, '#fff0c2', 6)
def radiator(x, y, w=200, h=120): return ''.join(rect(x + i * 26, y, 26, h, '#dcd6c8', 6, sw=3) for i in range(w // 26)) + line(f'M{x-14} {y+h-16}h{w+20}', 6)
def strip(x, y, w=220): return line(f'M{x+30} 0V{y}M{x+w-30} 0V{y}', 3) + rect(x, y, w, 20, '#f7f4e2', 4)
def door(x, y, w, h, col, knob=1): return rect(x - 14, y - 14, w + 28, h + 14, shade(col, .75)) + rect(x, y, w, h, col) + rect(x + 22, y + 26, w - 44, h * .36, shade(col, .9), 3, sw=3) + rect(x + 22, y + h * .52, w - 44, h * .38, shade(col, .9), 3, sw=3) + oval(x + (w - 24 if knob > 0 else 24), y + h * .5, 9, 9, '#d9a441', sw=3)
def house(x, y, s, col, lit=(), roof='#4a3a38'):
    o = rect(0, 0, 260, 300, col) + path('M-20 0L130-110L280 0Z', roof) + rect(196, -110, 34, 70, shade(col, .8))
    for i, (a, b) in enumerate(((30, 40), (160, 40), (30, 180))): o += rect(a, b, 70, 76, '#f2c56b' if i in lit else '#2c3644') + line(f'M{a+35} {b}v76M{a} {b+38}h70', 3)
    return f'<g transform="translate({x} {y}) scale({s})">{o}{rect(160, 170, 70, 130, shade(col, .55))}</g>'
def tree(x, y, s=1, col='#54733f'): return f'<g transform="translate({x} {y}) scale({s})">' + rect(-14, -120, 28, 124, '#5f432e') + path('M-90-130a60 60 0 0 1 10-90a74 74 0 0 1 140-14a62 62 0 0 1 44 100a56 56 0 0 1-60 36h-92a50 50 0 0 1-42-32z', col) + line('M-40-190q20-20 44-10M20-150q26-6 34-26', 4, shade(col, .8)) + '</g>'
def poster(x, y, w, h, col, *t): return rect(x, y, w, h, col, sw=3) + ''.join(text(x + w / 2, y + 30 + i * 26, s, z) for i, (s, z) in enumerate(t))
def rain(n=60): return ''.join(line(f'M{(i*263)%1640} {(i*151)%860}l-10 34', 3, '#b9c8d6', opacity='.5') for i in range(n))
def car(x, y, s=1, col='#7d5360'): return f'<g transform="translate({x} {y}) scale({s})">' + path('M0 0q4-46 60-50l50-50q10-10 30-10h120q22 0 36 16l40 46q50 6 56 48z', col) + path('M124-52l34-38h48v38zM218-90h42q12 0 20 10l22 28h-84z', '#9fb4c0') + ''.join(oval(a, 2, 34, 34, '#2b2b2f') + oval(a, 2, 14, 14, '#b9bdc2') for a in (84, 300)) + oval(382, -26, 9, 12, '#f2c56b') + '</g>'
def rows(n, y, w, x0=0, gap=0, cloth='#e9e2cf', bw=130):
    return ''.join(table(x0 + i * (w + gap), y, w, 40 * bw / 130, legs=int(90 * bw / 130), cloth=cloth) + setboard(x0 + i * (w + gap) + w / 2 - bw * .1, y + 36 * bw / 130, bw) for i in range(n))
def bed(x, y, w, h, quilt, head='#4a3829'): return rect(x - 26, y - 90, 26, h + 150, head) + rect(x, y, w, h, '#d9d4c8', 10) + rect(x + 16, y - 30, 130, 50, '#eef0f0', 18) + path(f'M{x+130} {y-10}H{x+w}q14 0 14 20V{y+h}H{x+130}Z', quilt) + rect(x + w, y - 20, 22, h + 80, head)

# ---- the places ----
@loc('mikes-house', "Mike's house")
def _():
    kid = path('M0 0', w=1)
    return [
      layer('Room', room('#7d6147', '#5b4231'), boards(600, '#5b4231')),
      layer('Window', window(120, 120, 300, 260, '#1e2733', extra=glow(270, 250, 60, .15)), path('M96 96q40 150 6 300h-26V96zM444 96q-40 150-6 300h26V96z', '#a63f35')),
      layer('Pantry door and score', door(520, 170, 190, 430, '#c9b48c'), rect(548, 210, 134, 180, '#f0e6cc', sw=3), text(582, 238, 'M', 22), text(648, 238, 'S', 22), *[line(f'M{566+ (i%2)*20} {252+(i//2)*22}v16m5-16v16m5-16v16M{562+(i%2)*20} {266+(i//2)*22}l18-10', 2) for i in range(10)], line('M640 252v16m6-16v16m6-16v16', 2)),
      layer('Fridge', rect(1240, 130, 230, 490, '#dcd6c6', 12), line('M1240 320h230', 5), line('M1264 230v60M1264 350v90', 9, '#8f8a7c'), rect(1300, 170, 110, 90, '#f7f3e8', sw=3), line('M1314 244h22v-16h18v-14h18v-14h22', 5, '#a63f35'), rect(1322, 362, 70, 50, '#f0dc8c', sw=3), oval(1310, 166, 6, 6, '#5a7d5a', sw=2)),
      layer('Filing cabinet', rect(1040, 330, 150, 280, '#7f8a83', 4), *[rect(1054, 346 + i * 64, 122, 52, '#8f9a93', 3, sw=3) + rect(1096, 362 + i * 64, 38, 10, '#cfd3cc', 2, sw=2.5) for i in range(4)]),
      layer('Chairs behind', chair(560, 500, 1.1), chair(870, 500, 1.1)),
      layer('Table', table(430, 640, 760, 80, '#a87850', 150)),
      layer('On the table', setboard(800, 712, 250, False), rect(560, 662, 24, 36, '#f5f1e8', 6), oval(572, 662, 12, 6, '#b9bdc2', sw=3), path('M1010 676l90-8 10 26-94 8z', '#f7f3e8'), path('M1030 662l84 4 4 26-86-4z', '#e8dcc4'), rect(470, 676, 34, 38, '#5a7d9a', 5), line('M504 684q16 2 12 14t-12 8', 4), *[oval(a, 706, 34, 9, '#f7f3e8', sw=3) for a in (640,)]),
      layer("Sam's chair with his jacket", chair(1220, 560, 1.2), limb('M1222 574Q1190 640 1204 716', 26, '#7b8087'), limb('M1338 574Q1372 640 1356 716', 26, '#7b8087'), path('M1216 560Q1280 530 1346 560L1352 706Q1280 724 1208 706Z', '#7b8087'), path('M1244 548Q1280 536 1318 548L1306 574Q1280 562 1256 574Z', '#8b9096'), line('M1280 566V714', 3, '#cfd3d6'), line('M1226 660l30 6M1334 660l-30 6', 3.5, '#62666d')),
      layer('Lamp', glow(800, 170, 460, .55), lampshade(800, 90)),
    ]
@loc('walk-home', 'The walk home')
def _(): return [
      layer('Sky', flat(0, 0, W, H, '#222e40'), oval(1300, 130, 44, 44, '#e8dcb8', None), *[oval((i * i * 137 + i * 61) % 1600, (i * i * 53 + i * 17) % 220, 2.5, 2.5, '#cfd8e6', None) for i in range(26)]),
      layer('Houses', house(-60, 330, 1, '#4f4450'), house(240, 310, 1.05, '#5b4a48', (0,)), house(560, 330, 1, '#48505a'), house(860, 310, 1.05, '#564b4a', (1, 2)), house(1180, 330, 1, '#4a4550'), house(1460, 310, 1.05, '#53504a')),
      layer('Road', flat(0, 630, W, 60, '#5a5a60'), rect(-10, 686, W + 20, 16, '#7a7a80'), flat(0, 702, W, 198, '#33353c'), *[flat(80 + i * 260, 790, 120, 12, '#c9c3ae') for i in range(6)]),
      layer('Postbox', rect(1240, 510, 90, 150, '#a63f35', 14), path('M1234 520q51-46 102 0z', '#a63f35'), rect(1256, 550, 58, 10, INK, 3), rect(1262, 580, 46, 40, '#f0e6cc', 2, sw=3)),
      layer('Street lamp', glow(420, 230, 330, .6), line('M330 650V240q0-40 44-40h40', 12, '#1b1c20'), path('M396 194h52l12 26h-76z', '#1b1c20'), oval(422, 224, 24, 8, '#ffe9b0', None)),
    ]
@loc('sams-bedroom', "Sam's bedroom")
def _(): return [
      layer('Room', room('#3f4856', '#2d2a29'), boards(600, '#2d2a29')),
      layer('Window', window(180, 110, 320, 280, '#141c29', '#8a8f98', extra=oval(420, 190, 28, 28, '#e8dcb8', None))),
      layer('Door that does not quite shut', flat(1296, 150, 216, 452, '#e9b84f'), path('M1310 160L1490 140V620L1310 602Z', '#6a6258'), oval(1332, 390, 9, 9, '#c9a24b', sw=3), path('M1296 602h216l60 120h-330z', '#e9b84f', None, opacity='.25')),
      layer('Bed', bed(560, 520, 560, 130, '#51617a'), path('M860 520q60-70 150-30l110 30v30H850z', '#5d6f8b')),
      layer('Laptop under the blanket', glow(860, 500, 170, .3), path('M800 520l24-74h110l-14 74z', '#20242c'), path('M812 512l20-58h88l-12 58z', '#8fc0dd', w=3)),
      layer('Bedside', rect(380, 560, 130, 130, '#5f4a38'), line('M380 624h130', 4), rect(400, 536, 74, 22, '#a63f35', 2), text(437, 552, 'MATHS', 13, '#f0e6cc'), rect(424, 582, 40, 10, '#c9a24b', 3, sw=2.5)),
      layer('Jacket on the floor', path('M1160 760q60-50 130-20l80 10q30 40-20 50l-180 8q-50-10-10-48z', '#7b8087'), line('M1220 750l30 46', 3, '#cfd3d6')),
      layer('Moonlight', path('M200 400H480L760 900H330Z', '#a9c1dd', None, opacity='.10')),
    ]
@loc('chess-club', 'The chess club')
def _(): return [
      layer('Room', room('#6f7a6a', '#5c5040', 560), flat(0, 0, W, 60, '#d6d3c2'), ''.join(line(f'M{i*200} 0v60', 3, '#aaa794') for i in range(9))),
      layer('Sign', rect(560, 130, 480, 130, '#ece4cf'), text(800, 196, 'CHESS CLUB', 52), text(800, 240, 'NOT YOGA', 28, '#a63f35', weight='400', font_style='italic'), oval(578, 146, 6, 6, '#a63f35', sw=2), oval(1022, 146, 6, 6, '#a63f35', sw=2)),
      layer('Noticeboard', rect(1160, 120, 330, 220, '#b98a55'), poster(1184, 142, 90, 120, '#f7f3e8', ('SWISS', 15)), poster(1290, 140, 84, 80, '#f0dc8c', ('FETE', 15)), rect(1290, 238, 84, 80, '#dfe9ee', sw=3), rect(1390, 146, 80, 160, '#f7f3e8', sw=3), *[line(f'M{1400} {176+i*16}h58', 2.5, '#6b5a4d') for i in range(7)]),
      layer('Radiators', radiator(60, 420, 210), radiator(1330, 420, 180)),
      layer('Window', window(90, 130, 300, 230, '#2b3646', '#d8d2be', (3, 1))),
      layer('Tables at the back', rows(4, 500, 250, 120, 120, None, 140).replace('#e9e2cf', '#8a6242') if False else ''.join(table(110 + i * 380, 520, 250, 46, '#8a6242', 90) + setboard(225 + i * 380, 562, 140) for i in range(4))),
      layer('Low table with infants chairs', table(80, 740, 360, 56, '#c98f4e', 70), setboard(250, 790, 190, False), chair(70, 700, .62, '#a63f35'), chair(380, 700, .62, '#5a7d9a')),
      layer('Tables at the front', table(560, 690, 440, 80, '#8a6242', 110), setboard(760, 764, 230), table(1100, 690, 440, 80, '#8a6242', 110), setboard(1290, 764, 230)),
      layer('Third chair along', chair(700, 740, 1.15, '#6b4b33')),
      layer('Biscuit tin', rect(1450, 706, 84, 50, '#5a7d9a', 6), oval(1492, 706, 42, 12, '#7fa0ba'), text(1492, 740, 'BISCUITS', 13, '#fff')),
      layer('Strip lights', *[strip(120 + i * 380, 70) + glow(230 + i * 380, 90, 220, .16) for i in range(4)]),
    ]
@loc('community-hall', 'The community hall')
def _(): return [
      layer('Room', room('#8d7a5c', '#6b5238', 540, '#5f4b36'), boards(540, '#6b5238', 9)),
      layer('Windows', *[window(60 + i * 330, 70, 220, 190, '#93a6ae', '#e0d3b8', (2, 1)) for i in range(2)]),
      layer('Banner', rect(700, 70, 640, 84, '#a63f35'), text(1020, 126, 'UNDER-18 RAPIDPLAY', 48, '#fff4dc'), rect(1070, 158, 230, 34, '#e8dcc4', sw=3), text(1185, 182, 'blood drive', 20, '#8a6a58', weight='400')),
      layer('First aid poster', rect(1410, 120, 130, 180, '#f7f3e8'), rect(1455, 146, 40, 14, '#4b8a5c', 0, None), rect(1468, 133, 14, 40, '#4b8a5c', 0, None), *[line(f'M1430 {196+i*20}h90', 3, '#8a7a68') for i in range(4)]),
      layer('Tea urn', table(1290, 420, 260, 40, '#8a6242', 90, '#e9e2cf'), rect(1370, 320, 90, 120, '#b9bdc2', 12), rect(1360, 312, 110, 18, '#8c9296', 8), rect(1402, 404, 26, 12, INK, 3), *[rect(1480 + i * 24, 420, 18, 20, '#f7f3e8', 3, sw=2.5) for i in range(3)], line('M1400 296q-10-18 0-34M1430 296q-10-18 0-34', 4, '#efe6d8', opacity='.7')),
      layer("Mr. Okoro's table", table(1010, 380, 230, 40, '#8a6242', 90, '#e9e2cf'), path('M1060 414q24-44 48 0z', '#d9a441'), rect(1130, 392, 70, 18, '#f7f3e8', 2, sw=3), line('M1140 390l50-10', 4, '#d9a441')),
      layer('Back row of boards', rows(6, 470, 225, 40, 35, '#efe9da', 118)),
      layer('Front row of boards', rows(4, 680, 350, 40, 40, '#f4efe2', 190)),
      layer('Light', *[glow(200 + i * 400, 40, 260, .18) for i in range(4)]),
    ]
@loc('gareds-car', "Gared's car")
def _(): return [
      layer('Night road', flat(0, 0, W, H, '#1c2533'), path('M0 560L640 330H960L1600 560V900H0Z', '#2c3038'), *[path(f'M{800-w} {y}h{2*w}l{w*.4:.0f} {h}h-{2*w+w*.8:.0f}z', '#e0d3a0', None) for w, y, h in ((4, 345, 16), (7, 380, 26), (12, 430, 40), (20, 500, 70))]),
      layer('Lights along the road', *[glow(x, y, r, .8) + line(f'M{x} {y}V{y+r*1.6:.0f}', 4, '#10141b') for x, y, r in ((560, 270, 40), (430, 230, 64), (230, 170, 100), (1040, 270, 40), (1170, 230, 64), (1380, 170, 100))]),
      layer('Tail lights ahead', oval(770, 346, 6, 4, '#e0453a', None), oval(800, 346, 6, 4, '#e0453a', None)),
      layer('Rain', rain(46)),
      layer('Windscreen frame', path('M0 0H1600V900H0ZM120 90Q800 20 1480 90L1590 620Q800 520 10 620Z', '#15171b', w=6, fill_rule='evenodd')),
      layer('Mirror', line('M800 40V100', 12), rect(640, 96, 320, 90, '#2a2d33', 26), rect(656, 108, 288, 66, '#4a5868', 18, sw=3), line('M740 132q20-12 40 0M820 132q20-12 40 0', 5, '#c9b9a0'), oval(760, 146, 7, 7, INK, None), oval(840, 146, 7, 7, INK, None)),
      layer('Dashboard', path('M0 640Q800 530 1600 640V900H0Z', '#25272d', w=6), glow(420, 720, 190, .35), rect(900, 690, 260, 90, '#15171b', 10), text(1030, 746, 'LONG WAVE', 26, '#e9b84f'), oval(930, 810, 20, 20, '#4a4d55'), oval(1130, 810, 20, 20, '#4a4d55'), rect(1250, 690, 250, 130, '#30333a', 12), rect(1360, 710, 36, 10, '#7a7d85', 4, sw=3)),
      layer('Dials', *[oval(x, 700, 62, 62, '#12141a') + line(f'M{x} 700l{d} -34', 6, '#e9b84f') + ''.join(oval(x + a, 700 + b, 3, 3, '#cfd8e6', None) for a, b in ((-46, 0), (-34, -32), (0, -46), (34, -32), (46, 0))) for x, d in ((350, -18), (500, 24))]),
      layer('Steering wheel', f'<ellipse cx="425" cy="860" rx="250" ry="200" fill="none" stroke="{INK}" stroke-width="46"/>', '<ellipse cx="425" cy="860" rx="250" ry="200" fill="none" stroke="#3d342c" stroke-width="34"/>', path('M330 800h190l40 60H290z', '#3d342c')),
      layer('Bread bag on the seat', path('M1180 830q-20 60 0 90h200q20-40 0-90q-100 20-200 0z', '#e7ded0'), oval(1240, 872, 38, 26, '#c98f4e'), oval(1320, 876, 38, 26, '#d49b58')),
    ]
@loc('sams-kitchen', "Sam's kitchen")
def _(): return [
      layer('Room', room('#5a5f63', '#3f3d3c'), *[line(f'M0 {660+i*70}H1600', 3, '#33312f') for i in range(4)], *[line(f'M{i*200-200} 900L{i*140+100} 600', 3, '#33312f') for i in range(11)]),
      layer('Window', window(560, 110, 330, 220, '#161d29', '#a7a69c')),
      layer('Units and sink', rect(300, 400, 900, 26, '#a39c8e'), rect(310, 426, 880, 190, '#77736b'), *[rect(326 + i * 220, 442, 200, 160, '#827e75', 3, sw=3) + rect(500 + i * 220, 460, 12, 40, '#b9bdc2', 3, sw=2.5) for i in range(4)], path('M600 400h260l-14 50H614z', '#b9bdc2'), line('M730 400v-60q0-20 24-20h16v22', 12), line('M730 400v-60q0-20 24-20h16v22', 6, '#cfd3d6')),
      layer('Full sink', *[oval(640 + i * 44, 396 - (i % 2) * 10, 32, 9, '#e8e2d4', sw=3) for i in range(5)], rect(812, 366, 30, 34, '#8b9ba5', 4), line('M650 390l-14-34M700 388l10-40', 5, '#cfd3d6')),
      layer('Drawer left open', rect(986, 442, 200, 50, '#8d8980', 3), path('M976 492h220l14 34H962z', '#6b675f'), line('M1000 508q20-10 36 0t40-4', 4, '#d9c9a0'), rect(1100, 500, 40, 14, '#a63f35', 2, sw=2.5), rect(1150, 500, 22, 10, '#d9a441', 3, sw=2.5)),
      layer('Phone on the wall', rect(1300, 230, 90, 140, '#d8d2c2', 10), rect(1286, 222, 26, 150, '#c9c2b0', 12), *[rect(1326 + (i % 3) * 18, 270 + (i // 3) * 20, 12, 12, '#8f8a7c', 2, sw=2) for i in range(12)], line('M1300 372q-30 60 10 80t-10 60', 4)),
      layer('Table', table(420, 640, 620, 80, '#7a6650', 140), oval(620, 690, 46, 13, '#8f949a'), line('M610 684l30-10', 6, '#efe6d8'), rect(740, 654, 48, 48, '#cfc6b4', 6), line('M788 664q20 4 14 18t-14 12', 5), oval(764, 656, 22, 6, '#3a2a20', sw=3)),
      layer('One chair out', chair(1110, 590, 1.2, '#6b5a48')),
      layer('Stripped place on the door', door(60, 150, 190, 450, '#6e6a60', -1), rect(120, 270, 70, 50, '#8f8b80', 0, None)),
      layer('Headlights across the ceiling', path('M0 0H1600V70L900 40L300 110L0 80Z', '#f2e2b0', None, opacity='.16')),
    ]
@loc('sams-house', "Sam's house")
def _(): return [
      layer('Landing wall', flat(0, 0, W, H, '#6d6152'), *[''.join(path(f'M{x} {y}q12-16 26-4l12-4-8 12q-14 14-30-4zM{x+4} {y+8}l-10 8', '#5a4a3a', '#4a3c2f', 2) for x in range(40 + (j % 2) * 70, 1600, 140)) for j, y in enumerate(range(50, 560, 90))]),
      layer('Landing', path('M620 600H1600V660H620Z', '#6f4c3a'), rect(620, 640, 990, 270, '#54463a')),
      layer("Sam's door", door(1240, 200, 200, 400, '#7f7566'), flat(1240, 594, 200, 7, '#f2c56b')),
      layer('Other door', door(900, 200, 200, 400, '#7f7566', -1)),
      layer('Stairs', path('M20 940V884h100v-48h100v-48h100v-48h100v-48h100v-48h104V940Z', '#5f5144'), *[path(f'M{620-i*100} {640+i*48}h-104v48h104z', shade('#6f4c3a', 1 - i * .05)) + flat(622 - i * 100 - 100, 642 + i * 48, 96, 12, '#8a3f38') for i in range(6)]),
      layer('Third step', path('M116 838h110', '#fff', '#f2c56b', 4, opacity='.0'), line('M236 826l-20-10M240 818l-14-20M250 814l-2-22', 4, '#f2c56b')),
      layer('Banister', *[rect(632 - i * 100, 420 + i * 48, 14, 224, '#8a6a4a', sw=3) for i in range(6)], line('M660 420L110 690', 28), line('M660 420L110 690', 20, '#9a7650'), rect(640, 380, 34, 270, '#8a6a4a'), oval(657, 374, 22, 18, '#9a7650')),
      layer('Landing light', glow(980, 120, 420, .6), line('M980 0V70', 5), oval(980, 100, 26, 30, '#fff0c2'), rect(966, 62, 28, 18, '#6b5a48', 3)),
      layer('Kitchen chair', chair(1090, 470, .85, '#6b5a48')),
    ]
@loc('school', 'School')
def _(): return [
      layer('Room', room('#c9c3a8', '#7a6a52', 580)),
      layer('Board', rect(420, 110, 760, 300, '#2f4a3f'), rect(404, 408, 792, 20, '#8a6242'), line('M620 340L760 170L900 340Z', 5, '#eef0e2'), text(600, 360, 'A', 28, '#eef0e2'), text(760, 158, 'B', 28, '#eef0e2'), text(920, 360, 'C', 28, '#eef0e2'), line('M980 200h130M980 240h90M980 280h110', 4, '#cfd8c8'), rect(700, 396, 60, 12, '#f7f3e8', 3, sw=2.5)),
      layer('Frosted windows', window(40, 110, 300, 320, '#b9c8d2', '#efe9da', (2, 2)), window(1260, 110, 300, 320, '#b9c8d2', '#efe9da', (2, 2)), *[line(f'M{x} {y}l16-16M{x+4} {y-14}l10 12M{x-8} {y-4}h28', 3, '#fff') for x, y in ((80, 180), (140, 250), (260, 170), (290, 370), (90, 390), (1310, 190), (1380, 380), (1500, 180), (1520, 360))]),
      layer('Radiator', radiator(80, 460, 210, 100)),
      layer('Desks', *[table(x, y, w, d, '#c9a070', l) for y, w, d, l, xs in ((560, 230, 40, 90, (120, 460, 800, 1140)), (720, 320, 60, 120, (60, 480, 900, 1300))) for x in xs]),
      layer('Chairs', *[chair(x, 690, 1.05, '#5a7d9a') for x in (160, 580, 1000, 1400)]),
      layer('On the desks', rect(540, 734, 110, 34, '#a63f35', 2), text(595, 757, 'MATHS', 18, '#f0e6cc'), piece('p', 700, 768, .9), piece('n', 730, 768, .9), path('M960 736l100-4 12 34-116 4z', '#f7f3e8')),
    ]
@loc('alterations-shop', 'The alterations shop')
def _(): return [
      layer('Room', room('#8a6f66', '#5b463b', 590)),
      layer('Wide window', window(60, 90, 640, 340, '#aebfc6', '#5f7a4c', (3, 1), extra=flat(74, 330, 612, 86, '#8b8f94')), text(380, 156, 'SNOITARETLA', 40, '#e9d9a8', opacity='.85')),
      layer('Rail of trousers in cellophane', line('M780 130H1230', 12), line('M780 130H1230', 6, '#cfd3d6'), *[line(f'M{820+i*74} 130v18', 4) + path(f'M{796+i*74} 150h52l6 260h-26l-6-190-6 190h-26z', c) + path(f'M{788+i*74} 140h68l8 292h-84z', '#e6f0f4', '#cfdde4', 3, fill_opacity='.28') for i, c in enumerate(('#54677a', '#7d5360', '#5f6b4a', '#8a6a48', '#3f4450', '#6a5a78'))]),
      layer('Shelf and the cup of zips', rect(1290, 250, 270, 18, '#6b4b33'), path('M1370 160h80q0 60-26 70v14h16v8h-60v-8h16v-14q-26-10-26-70z', '#d9a441'), line('M1370 172q-30 0-24 24t30 18M1450 172q30 0 24 24t-30 18', 7), *[line(f'M{1382+i*14} 162q{(i-2)*6}-30 {(i-2)*14}-34', 5, c) for i, c in enumerate(('#a63f35', '#54677a', '#5a7d5a', '#e8dcc4', '#7d5360'))], *[rect(1490 + i * 24, 214, 18, 36, c, 4, sw=3) for i, c in enumerate(('#a63f35', '#5a7d9a'))]),
      layer('Curtain at the back', path('M1310 290H1560V590H1310Z', '#6f3f49'), line('M1350 290v300M1400 290v300M1450 290v300M1500 290v300', 4, '#54303a')),
      layer('Cutting table', table(300, 600, 900, 110, '#a87850', 150)),
      layer('Chalk board on grey felt', path('M560 610H880L930 704H510Z', '#8a8f96'), *[line(f'M{568+i*38} 616L{524+i*49} 698', 2.5, '#f7f7f2') for i in range(9)], *[line(f'M{566-i*5.4:.0f} {616+i*10.3:.0f}H{872+i*5.6:.0f}', 2.5, '#f7f7f2') for i in range(9)], *[oval(x, y, 11, 6, c, sw=2.5) for x, y, c in ((620, 640, '#a63f35'), (690, 660, '#e8dcc4'), (760, 634, '#2f3238'), (800, 676, '#d9a441'), (600, 684, '#e8dcc4'), (850, 650, '#2f3238'))]),
      layer('Steam iron', path('M1010 690q0-50 70-54l60 4q10 40 10 50z', '#8fa3ae'), line('M1040 640q30-40 80-4', 12), line('M1040 640q30-40 80-4', 6, '#2f3238'), line('M1000 640q-20-20-4-40t-6-40M970 660q-20-20-6-36', 5, '#efe6e0', opacity='.75')),
      layer('Scissors and pins', line('M390 690l90-50M394 648l86 40', 9), line('M390 690l90-50M394 648l86 40', 5, '#c3c9cd'), path('M420 612q20-20 44 0q-6 16-22 16t-22-16z', '#a63f35'), *[line(f'M{430+i*10} 604v-16', 2.5, '#d9dde0') for i in range(4)]),
      layer('Armchair', path('M60 560q0-60 60-60h110q60 0 60 60v160H60z', '#5f6b4a'), rect(36, 610, 60, 130, '#6f7c57', 20), rect(254, 610, 60, 130, '#6f7c57', 20), rect(94, 650, 162, 50, '#6f7c57', 14)),
      layer('Lamp', glow(750, 160, 380, .35), lampshade(1000, 40, '#d08a4e', 100)),
    ]
@loc('bus-stop', 'The bus stop')
def _(): return [
      layer('Sky and town', flat(0, 0, W, H, '#6e7c88'), *[house(-40 + i * 300, 330, .95, c) for i, c in enumerate(('#7a6f70', '#6c6a6e', '#786a62', '#70747a', '#7a6f70', '#6c6a6e'))]),
      layer('Road', flat(0, 600, W, 80, '#8a8a8c'), rect(-10, 676, W + 20, 16, '#a3a3a3'), flat(0, 692, W, 208, '#4d5057'), path('M200 760q120-20 260 0t240 0v20q-240 20-500 0z', '#7d8a96', None, opacity='.6')),
      layer('Number 6', rect(980, 270, 640, 400, '#a63f35', 22), rect(980, 500, 640, 16, '#e8dcc4', 0, None), *[rect(1130 + i * 160, 330, 140, 130, '#b9cdd6', 8) for i in range(3)], rect(1000, 330, 104, 300, '#b9cdd6', 6), line('M1052 330v300', 5), rect(1130, 284, 230, 38, '#15171b', 4), text(1245, 313, '6  TOWN', 28, '#f2c56b'), *[oval(x, 676, 50, 50, '#26272b') + oval(x, 676, 20, 20, '#b9bdc2') for x in (1190, 1500)], oval(996, 600, 12, 16, '#f2e2b0')),
      layer('Shelter', path('M160 230H760L790 270H130Z', '#3f5a4c'), rect(180, 270, 540, 330, '#c9dbe2', 0, fill_opacity='.35'), rect(170, 270, 16, 340, '#3f5a4c'), rect(712, 270, 16, 340, '#3f5a4c'), rect(250, 500, 400, 20, '#8a6242'), line('M290 520v80M610 520v80', 12), rect(560, 300, 120, 150, '#f7f3e8', sw=3), text(620, 328, 'TIMES', 18), *[line(f'M576 {346+i*18}h88', 2.5, '#6b5a4d') for i in range(5)]),
      layer('Stop sign', rect(820, 250, 14, 360, '#5a5d63'), rect(776, 210, 104, 90, '#d9a441', 10), text(828, 268, '6', 50)),
      layer('Rain', rain(120)),
    ]
@loc('leisure-centre', 'The leisure centre')
def _(): return [
      layer('Hall', room('#9aa39a', '#c2935a', 440, '#6f7a72'), flat(0, 0, W, 90, '#7f8a84'), *[line(f'M{i*160} 0L{i*110+240} 90', 6, '#5f6a64') for i in range(12)]),
      layer('Badminton lines', line('M200 440L-100 900M1400 440L1700 900M620 440L520 900M980 440L1080 900M0 560H1600M0 760H1600', 7, '#f7f3e8'), line('M400 440L200 900M1200 440L1400 900', 6, '#5a7d9a')),
      layer('Stage', rect(480, 330, 640, 120, '#7a5438'), flat(484, 270, 632, 60, '#a63f35'), path('M480 130H1120V330H480Z', '#8b3038'), line('M540 130v200M620 130v200M700 130v200M780 130v200M860 130v200M940 130v200M1020 130v200', 4, '#6a232b'), rect(690, 150, 220, 74, '#f7f3e8'), text(800, 204, 'OPEN', 50), glow(800, 260, 260, .5), table(690, 300, 220, 28, '#8a6242', 50), setboard(790, 326, 110)),
      layer('Rope', *[rect(500 + i * 200, 420, 10, 70, '#d9a441', 4, sw=3) for i in range(4)], *[line(f'M{506+i*200} 430q100 50 200 0', 8, '#a63f35') for i in range(3)]),
      layer('Climbing wall bars', *[rect(30 + j * 1310, 160 + i * 34, 230, 12, '#b98a55', 4, sw=3) for i in range(8) for j in range(2)]),
      layer('Rows of boards', rows(9, 480, 150, 20, 26, '#e9e2cf', 84), rows(6, 590, 220, 20, 48, '#efe9da', 128), rows(4, 740, 330, 30, 70, '#f4efe2', 190)),
      layer('Bowl of phones', table(1400, 440, 190, 28, '#8a6242', 50), path('M1430 404h130l-20 50h-90z', '#5a7d9a'), *[rect(1440 + i * 23, 372 - (i % 2) * 8, 18, 38, '#26272b', 4, sw=3) + rect(1443 + i * 23, 378 - (i % 2) * 8, 12, 10, c, 1, sw=1.5) for i, c in enumerate(('#e9a0a0', '#f0dc8c', '#a9d0a9', '#e9a0a0', '#f0dc8c'))]),
    ]
@loc('road', 'On the road')
def _(): return [
      layer('Sky', flat(0, 0, W, H, '#5c6a7c'), path('M0 420Q260 330 560 400T1100 380T1600 410V900H0Z', '#4d5e50')),
      layer('Hedges', path('M0 520q80-60 160-20t160-10t160 10l80 30V640H0zM1040 530q80-60 160-24t160-12t160 10t100 0V640h-580z', '#3f5240')),
      layer('Road', path('M600 480H1000L1640 900H-40Z', '#3b3f47'), *[path(f'M{800-w} {y}h{2*w}l{w*.5:.0f} {h}h-{3*w:.0f}z', '#e0d3a0', None) for w, y, h in ((4, 495, 18), (7, 530, 32), (12, 590, 56), (20, 690, 100))]),
      layer('Road sign', rect(1290, 330, 14, 260, '#7a7d82'), rect(1180, 240, 240, 110, '#3f6b52', 8), text(1300, 286, 'RING ROAD', 28, '#fff'), text(1300, 326, '2 miles', 24, '#fff', weight='400')),
      layer("Len's car with the hazards on", car(200, 740, 1.35, '#7d8a6a'), glow(236, 700, 60, .9), glow(712, 706, 60, .9), oval(222, 704, 10, 14, '#f2a33b')),
      layer('Car waiting politely', car(1080, 600, .55, '#54677a')),
      layer('Tree', tree(120, 560, 1.3, '#4a5f42'), tree(1500, 600, 1.1, '#4a5f42')),
      layer('Rain', rain(70)),
    ]
@loc('village-hall', 'The village hall')
def _(): return [
      layer('Hall', room('#a08a68', '#7a5a3e', 640), boards(640, '#7a5a3e', 9)),
      layer('Stage', rect(120, 520, 1360, 130, '#6b4a33'), flat(124, 500, 1352, 24, '#8a6242'), flat(124, 90, 1352, 412, '#33463a')),
      layer('Painted forest', oval(800, 270, 60, 60, '#f0dc8c', sw=3), *[path(f'M{x} 500V{y}q-60 10-70-40t50-60q0-60 60-60t60 60q60 10 50 60t-70 40V500z', c) for x, y, c in ((260, 300, '#4f7048'), (470, 270, '#5f8052'), (1070, 280, '#5f8052'), (1290, 310, '#4f7048'), (660, 330, '#6f905c'), (900, 340, '#6f905c'))], rect(600, 158, 400, 40, '#8a6242', 4), text(800, 186, 'THIS WAY TO THE GIANT', 24, '#f3e6bd')),
      layer('Curtains', path('M100 60H1500V130Q1300 180 1100 130T700 130T300 130T100 130Z', '#8b3038'), path('M100 60h120q-10 260 30 460H100zM1500 60h-120q10 260-30 460h150z', '#8b3038'), line('M140 70v440M180 70v440M1460 70v440M1420 70v440', 4, '#6a232b')),
      layer('Boards between the trees', *[table(x, 440, 220, 36, '#8a6242', 60) + setboard(x + 100, 472, 124) for x in (320, 690, 1060)]),
      layer('Boards on the floor', *[table(x, 700, 380, 64, '#8a6242', 110) + setboard(x + 175, 760, 210) for x in (180, 640, 1100)]),
      layer('Radiator and cowbell', radiator(1500, 480, 80), path('M60 760h50l12 60H48z', '#c9a24b'), line('M72 760q12-20 26 0', 5)),
      layer("Moira's knitting", oval(1060, 744, 26, 22, '#c2553f'), line('M1040 736q22-8 42 4M1042 750q20 8 38 0', 3, '#94392a'), line('M1030 720l64 40', 4, '#d9dde0')),
    ]
@loc('school-hall', 'The school hall')
def _(): return [
      layer('Hall', room('#b9ab84', '#a5723f', 500, '#7a6642'), boards(500, '#a5723f', 11)),
      layer('Tall windows', *[window(90 + i * 300, 60, 190, 330, '#b7d0dc', '#f0ead8', (2, 3)) for i in range(4)]),
      layer('Wall bars and bench', *[rect(1300, 90 + i * 36, 260, 12, '#c9a070', 4, sw=3) for i in range(10)], rect(1300, 80, 14, 400, '#a87850'), rect(1546, 80, 14, 400, '#a87850'), rect(1270, 470, 310, 18, '#a87850'), line('M1300 488v50M1550 488v50', 12)),
      layer('Sheet on the wall', rect(1190, 170, 80, 110, '#f7f3e8', sw=3), *[line(f'M1200 {190+i*14}h58', 2.5, '#6b5a4d') for i in range(6)]),
      layer('Rows of boards', rows(7, 470, 190, 20, 40, '#8a6242', 108), rows(5, 600, 260, 20, 60, '#8a6242', 150), rows(3, 750, 420, 60, 100, '#8a6242', 230)),
      layer('Sunlight', *[path(f'M{100+i*300} 390h170l260 510h-240z', '#fff2c4', None, opacity='.16') for i in range(4)]),
    ]
@loc('library-green', 'The library green')
def _(): return [
      layer('Sky', flat(0, 0, W, H, '#a9c6d3'), *[path(f'M{x} {y}q10-34 50-30q20-30 60-14q44-10 50 24q30 4 24 30H{x-4}q-20 0 4-10z', '#f3f1ea', None) for x, y in ((140, 130), (620, 90), (1280, 150))]),
      layer('Library', rect(860, 230, 580, 330, '#a5705a'), path('M830 230H1470L1150 90Z', '#7c5644'), rect(1040, 170, 220, 44, '#ece4cf', 3), text(1150, 202, 'LIBRARY', 32), *[window(890 + i * 140, 290, 90, 150, '#5f7480', '#ece4cf', (2, 2)) for i in (0, 1, 3)], door(1180, 380, 100, 180, '#3f5a4c')),
      layer('Grass', path('M0 540Q800 500 1600 540V900H0Z', '#76955b'), *[line(f'M{(i*331)%1600} {600+(i*97)%280}l6-14l6 14', 3, '#5f7c48') for i in range(50)]),
      layer('Trees', tree(170, 580, 1.8), tree(1520, 580, 1.3, '#5f8052')),
      layer('Speakers in the tree', rect(196, 320, 46, 62, '#2f3238', 5), oval(219, 338, 9, 9, '#6b7078', sw=2.5), oval(219, 362, 14, 14, '#6b7078', sw=2.5)),
      layer('Ice cream van', rect(480, 370, 330, 190, '#f0e2d0', 16), path('M480 440h330v40H480z', '#d98a94'), rect(530, 386, 160, 84, '#8fb0bd', 4), path('M520 386h180l16-26H504z', '#d98a94'), path('M716 386h70q16 40 20 70h-90z', '#b9cdd6'), oval(560, 566, 34, 34, '#26272b'), oval(740, 566, 34, 34, '#26272b'), path('M590 366l20-60h16l20 60z', '#d9a35a'), oval(618, 296, 30, 26, '#fbf4ea')),
      layer('Bunting', line('M250 250Q560 340 860 240', 4), *[path(f'M{290+i*56} {270+int(26*(1-((i-4.5)/4.5)**2))}h34l-17 34z', c, w=3) for i, c in enumerate(('#a63f35', '#d9a441', '#5a7d9a', '#5a7d5a') * 2 + ('#a63f35', '#d9a441'))]),
      layer('Bench', *[rect(1080, 590 + i * 26, 330, 16, '#8a6242', 4) for i in range(2)], rect(1060, 650, 370, 20, '#8a6242', 4), line('M1100 590v140M1390 590v140', 12)),
      layer('Square of tables', *[table(x, 660, 230, 40, '#c9a070', 70, '#f4efe2') + setboard(x + 105, 698, 134, False) for x in (330, 590, 850)], *[table(x, 780, 280, 50, '#c9a070', 60, '#f4efe2') + setboard(x + 130, 826, 164, False) for x in (60, 1190)]),
    ]
@loc('college', 'College')
def _(): return [
      layer('Sky', flat(0, 0, W, H, '#9fb0bb')),
      layer('Glass front', rect(200, 70, 1200, 560, '#5d7282'), *[rect(212 + (i % 10) * 118, 82 + (i // 10) * 136, 110, 128, '#e9d9a8' if (i * 7) % 5 == 0 else ('#86a0b0' if i % 3 else '#7892a2'), 2, sw=3) for i in range(40)]),
      layer('Staircase inside', *[line(f'M{360+i*34} {470-i*17}h34v-17', 7, '#2f3a42') for i in range(12)], line('M360 420L770 215', 6, '#d9a441')),
      layer('Sign', rect(560, 30, 480, 66, '#2f3a42', 4), text(800, 76, 'COLLEGE', 44, '#f7f3e8')),
      layer('Doors', rect(690, 480, 220, 156, '#2f3a42'), *[rect(702 + i * 102, 492, 94, 142, '#a9c1cd', 2, sw=3) for i in range(2)], line('M786 550v40M814 550v40', 6, '#f7f3e8')),
      layer('Paving', path('M0 630H1600V900H0Z', '#a39f94'), *[line(f'M{800+(i-6)*130} 630L{800+(i-6)*320} 900', 3, '#8a867c') for i in range(13)], line('M0 700H1600M0 790H1600', 3, '#8a867c')),
      layer('Drinks machine', rect(1300, 430, 130, 220, '#a63f35', 6), rect(1314, 446, 80, 130, '#dfe9ee', 3, sw=3), *[rect(1322 + (i % 3) * 24, 456 + (i // 3) * 38, 16, 28, ('#5a7d9a', '#d9a441', '#5a7d5a')[i % 3], 3, sw=2) for i in range(9)], rect(1318, 594, 90, 30, INK, 4)),
      layer('Bike rack and tree', tree(120, 700, 1.2, '#8a7a48'), *[line(f'M{230+i*44} 690v-50q0-20 18-20t18 20v50', 7, '#6b7078') for i in range(6)]),
    ]
@loc('sams-room', 'The room over the launderette')
def _(): return [
      layer('Room', room('#7c665a', '#4f3f38'), boards(600, '#4f3f38'), path('M1180 0L1600 190V0Z', '#6a564b')),
      layer('Window that looks at a wall', window(980, 130, 290, 260, '#8a5b46', '#d8cdb8', (2, 1), extra=''.join(line(f'M994 {168+i*26}h262', 3, '#6d4433') + ''.join(line(f'M{1010+(i%2)*24+j*48} {168+i*26}v26', 3, '#6d4433') for j in range(5)) for i in range(8)))),
      layer('Door with a lock', door(80, 170, 200, 430, '#8f8272'), rect(244, 420, 26, 40, '#d9a441', 4), oval(257, 436, 5, 5, INK, None), line('M257 440v10', 4), line('M270 436h22v-10M286 436v10', 5, '#d9a441')),
      layer('Postcards', *[rect(x, y, 84, 58, c, sw=3, transform=f'rotate({a} {x+42} {y+29})') + line(f'M{x+20} {y+44}v-22l12-14 12 14v22', 3) for x, y, c, a in ((400, 170, '#b9cdd6', -4), (500, 160, '#e9d9a8', 3), (600, 176, '#c9dbb8', -2), (450, 250, '#e8c0a8', 5), (560, 258, '#b9cdd6', -3))]),
      layer('Bed with the quilt', bed(360, 520, 560, 130, '#a8785a'), *[path(f'M{500+(i%6)*72} {514+(i//6)*46}h72v46h-72z', c, w=3) for i, c in enumerate(('#7a5c74', '#d9a441', '#5a7d5a', '#a63f35', '#54677a', '#e8dcc4', '#54677a', '#e8dcc4', '#7a5c74', '#5a7d5a', '#d9a441', '#a63f35', '#a63f35', '#5a7d5a', '#e8dcc4', '#7a5c74', '#54677a', '#d9a441'))]),
      layer('Ring to cook on', table(1040, 530, 320, 50, '#8a6242', 130), rect(1100, 520, 150, 34, '#dcd6c6', 5), oval(1175, 520, 46, 12, '#3a3532'), rect(1140, 474, 74, 44, '#8c9296', 5), line('M1214 490h50', 9), rect(1290, 520, 34, 40, '#a63f35', 3), text(1307, 546, 'BEANS', 9, '#fff')),
      layer('Travel set', rect(960, 640, 110, 70, '#6b4b33', 5) if False else path('M700 740h150l16 60H684z', '#6b4b33') + path('M712 746h126l12 44H700z', '#e3cfa8', w=3) + piece('k', 740, 786, .8) + piece('n', 772, 780, .8) + piece('k', 812, 786, .8, False)),
      layer('Red book behind the bed', rect(306, 640, 30, 60, '#a63f35', 2)),
      layer('Lamp and warm floor', glow(620, 180, 420, .35), glow(800, 900, 500, .3), lampshade(700, 40, '#d08a4e', 90)),
    ]
@loc('services', 'The motorway services')
def _(): return [
      layer('Room', room('#5f6d78', '#454b52', 560), *[line(f'M0 {620+i*70}H1600', 3, '#383d43') for i in range(4)], *[line(f'M{i*200-200} 900L{i*140+100} 560', 3, '#383d43') for i in range(11)]),
      layer('Window on the lorries', rect(80, 110, 820, 330, '#cfd3d6'), rect(96, 126, 788, 298, '#141b26', sw=3), *[rect(x, 270, 170, 100, c, 4) + rect(x + 172, 300, 56, 70, shade(c, .8), 6) + oval(x + 40, 374, 16, 16, '#0d0f13') + oval(x + 130, 374, 16, 16, '#0d0f13') + oval(x + 224, 344, 7, 7, '#f2e2b0', None) for x, c in ((130, '#7d5360'), (400, '#54677a'), (650, '#5a7d5a'))], glow(300, 170, 70, .8), glow(680, 170, 70, .8), rect(484, 126, 12, 298, '#cfd3d6', sw=3)),
      layer('Clock', oval(1010, 200, 60, 60, '#f7f3e8'), line('M1010 200l44 4M1010 200l22-24', 7), *[oval(1010 + a, 200 + b, 3, 3, INK, None) for a, b in ((0, -48), (48, 0), (0, 48), (-48, 0))]),
      layer('Swing door', rect(1120, 150, 190, 420, '#a9b0b5'), oval(1215, 260, 44, 44, '#dfe9ee'), rect(1140, 470, 150, 70, '#8c9296', 3, sw=3)),
      layer('Belt with trays', rect(1000, 560, 620, 34, '#2f3338'), rect(1000, 594, 620, 90, '#7f868c'), *[rect(1020 + i * 150, 536, 130, 22, c, 4) + oval(1064 + i * 150, 532, 34, 9, '#f7f3e8', sw=3) + rect(1108 + i * 150, 508, 24, 26, '#dfe9ee', 3, sw=3) + oval(1064 + i * 150, 527, 16, 5, '#a8785a', sw=2) for i, c in enumerate(('#9a5a42', '#5c7864', '#9a5a42', '#5c7864'))]),
      layer('Drinks machine', rect(1390, 170, 170, 330, '#2f5a7a', 8), glow(1475, 320, 190, .3), rect(1410, 196, 130, 180, '#e9f3f7', 4), *[rect(1422 + (i % 4) * 28, 210 + (i // 4) * 54, 18, 38, ('#a63f35', '#d9a441', '#5a7d5a', '#54677a')[(i + i // 4) % 4], 4, sw=2) for i in range(12)], rect(1420, 410, 110, 50, '#10151b', 4)),
      layer('Table by the window', table(300, 600, 420, 66, '#cfd3d6', 130), rect(470, 612, 38, 38, '#f7f3e8', 5), line('M508 620q14 4 10 14t-10 8', 4), line('M482 604q-8-14 0-26M498 604q-8-14 0-26', 3.5, '#dfe3e6'), rect(560, 622, 50, 26, '#f7f3e8', 3), chair(180, 560, 1.05, '#a63f35')),
      layer("Colin's board on an empty table", table(820, 730, 380, 64, '#cfd3d6', 110), setboard(1000, 790, 200, False)),
      layer('Mop and bucket', path('M110 780h120l-16 90h-88z', '#d9a441'), line('M170 800L230 560', 13), line('M170 800L230 560', 7, '#b98a55')),
      layer('Strip lights', *[strip(140 + i * 480, 50, 300) + glow(290 + i * 480, 70, 260, .16) for i in range(3)]),
    ]
@loc('hotel', 'The hotel by the roundabout')
def _():
    pat = ''.join(path(f'M{x} {y}q{r}-{r*.4:.0f} {2*r} 0q-{r} {r*.4:.0f}-{2*r} 0z', c, '#3a2030', 2.5) + oval(x + r, y, r * .3, r * .12, '#d9a441', None) for j, (y, r) in enumerate(((590, 34), (630, 44), (690, 56), (764, 70), (850, 84))) for x, c in ((k * r * 2.2 - (j % 2) * r, ('#8b3a5a', '#3f6b7a')[(k + j) % 2]) for k in range(int(1700 / (r * 2.2)) + 1)))
    return [
      layer('Room', room('#b9a37c', '#5f2f46', 560, '#6b4b33'), flat(0, 0, W, 70, '#e9dfc6')),
      layer('Carpet pattern', pat),
      layer('Panels and curtains', *[rect(60 + i * 390, 120, 300, 330, '#c9b48c', 3, sw=3) for i in range(4)], path('M470 110h40q-6 180 20 350h-60zM750 110h-40q6 180-20 350h60z', '#6a3f5a'), window(530, 130, 170, 280, '#9fb4a8', '#e9dfc6', (2, 2))),
      layer('Welcome sign', rect(900, 170, 220, 150, '#2f3238', 4), text(1010, 212, 'TODAY', 26, '#f7f3e8'), text(1010, 250, 'Chess', 24, '#e9d9a8', weight='400'), text(1010, 284, 'and a wedding', 22, '#e9d9a8', weight='400')),
      layer('Bowl of phones', table(1240, 470, 280, 40, '#6b4b33', 90, '#f4efe2'), path('M1310 440h140l-24 54h-92z', '#dfe9ee'), *[rect(1322 + i * 24, 412 - (i % 2) * 8, 18, 40, '#26272b', 4, sw=3) for i in range(5)]),
      layer('Tables', *[table(x, 590, 300, 50, '#6b4b33', 90, '#f4efe2') + setboard(x + 140, 636, 170) for x in (60, 440, 820)], *[table(x, 730, 380, 64, '#6b4b33', 70, '#f4efe2') + setboard(x + 175, 790, 215) for x in (180, 1080)]),
      layer('Empty chair at board seven', chair(1230, 680, 1.15, '#8b3038'), rect(1500, 740, 44, 34, '#f7f3e8', 3), text(1522, 766, '7', 26)),
      layer('Chandelier', glow(800, 100, 420, .5), line('M800 0V60', 6), path('M690 70q110 70 220 0', 'none', INK, 9), *[oval(690 + i * 55, 62 + (24 if 0 < i < 4 else 0) + (10 if i == 2 else 0), 13, 17, '#fff0c2') for i in range(5)]),
    ]
@loc('city-hall', 'The City Open')
def _(): return [
      layer('Glass roof', flat(0, 0, W, 460, '#a9c1cd'), *[line(f'M{x} 0Q{800+(x-800)*.72:.0f} 220 {800+(x-800)*.62:.0f} 420', 7, '#5f6f78') for x in range(-200, 1801, 160)], *[line(f'M-20 {y}Q800 {y-150} 1620 {y}', 6, '#5f6f78') for y in (130, 220, 310, 400)]),
      layer('End wall and old station clock', rect(480, 250, 640, 190, '#a5705a'), *[path(f'M{520+i*150} 440V350q50-60 100 0V440z', '#6f8794') for i in range(4)], oval(800, 276, 50, 50, '#f7f3e8'), line('M800 276V244M800 276l20 12', 6)),
      layer('Flags', *[line(f'M{120+i*200} 210v170', 6) + path(f'M{122+i*200} 214h90l-20 28 20 28h-90z', c) for i, c in enumerate(('#a63f35', '#5a7d5a', '#d9a441', '#54677a', '#7c4a5c', '#d08a4e', '#3d7c7a'))]),
      layer('Floor', flat(0, 440, W, 460, '#8f8578'), *[line(f'M{800+(i-8)*90} 440L{800+(i-8)*300} 900', 3, '#7a7165') for i in range(17)]),
      layer('Glass box on legs', line('M1300 470v110M1520 470v110', 12), rect(1270, 300, 280, 180, '#cfe3ea', 4, fill_opacity='.5'), rect(1262, 284, 296, 22, '#2f3a42', 4), rect(1300, 420, 220, 20, '#6b4b33'), line('M1400 420v-30q0-20 24-26', 6), oval(1430, 360, 11, 16, '#2f3238'), text(1410, 330, 'ON AIR', 20, '#a63f35')),
      layer('Man selling clocks', table(40, 470, 210, 36, '#8a6242', 70, '#5a7d5a'), *[rect(54 + i * 48, 446, 40, 28, '#6b4b33', 4, sw=3) + oval(64 + i * 48, 460, 7, 7, '#f7f3e8', sw=2) + oval(84 + i * 48, 460, 7, 7, '#f7f3e8', sw=2) for i in range(4)]),
      layer('Rows and rows of boards', rows(11, 520, 118, 280, 0, '#e9e2cf', 60).replace('x="280"', 'x="280"'), rows(9, 590, 160, 10, 20, '#efe9da', 88), rows(6, 680, 230, 10, 44, '#f4efe2', 132), rows(4, 790, 340, 20, 70, '#f7f3e8', 196)),
      layer('Pillar', rect(1180, 0, 70, 760, '#5f6f78'), rect(1160, 740, 110, 40, '#4c5a62'), rect(1160, 0, 110, 40, '#4c5a62')),
      layer('Light', path('M300 0H900L1200 900H100Z', '#fff6d8', None, opacity='.14')),
    ]
@loc('hotel-room', 'The hotel')
def _(): return [
      layer('Room', room('#4f4a58', '#3b2f38')),
      layer('Window and curtains', window(620, 100, 360, 280, '#18202e', '#8f8a90', (2, 1), extra=glow(730, 330, 40, .7) + glow(880, 300, 30, .6)), path('M560 80h90q-10 180 20 340H560zM1040 80h-90q10 180-20 340h110z', '#6a4a5e')),
      layer('Dreadful picture', rect(160, 130, 230, 160, '#8a6242'), rect(176, 146, 198, 128, '#93a6ae', sw=3), path('M176 274l70-70 40 40 40-54 48 84z', '#5a7d5a', w=3)),
      layer('Two beds', bed(120, 500, 520, 130, '#7a5c74'), f'<g transform="translate(1600 0) scale(-1 1)">{bed(110, 500, 520, 130, "#7a5c74")}</g>'),
      layer('Bedside lamp', rect(720, 510, 160, 130, '#6b4b33'), rect(790, 440, 20, 70, '#c9a24b'), path('M756 380h88l24 66H732z', '#f2d9a0'), glow(800, 430, 380, .7), rect(742, 494, 46, 16, '#26272b', 4, sw=3)),
      layer("Mike's bed on the floor", path('M560 780q240-40 500 0l30 70H530z', '#54677a'), rect(560, 754, 130, 50, '#e6e8e8', 20), path('M700 770q180-30 350 6l20 60H690z', '#6f86a0')),
      layer('Travel set on the end of the bed', path('M500 470h110l14 40H486z', '#6b4b33'), path('M510 474h90l10 30H500z', '#e3cfa8', w=3), piece('k', 530, 500, .7), piece('p', 556, 496, .7), piece('k', 584, 500, .7, False)),
      layer("Sam's phone on the chair", chair(1180, 640, 1.05, '#6b4b33'), rect(1216, 758, 54, 14, '#26272b', 4, sw=3), glow(1243, 750, 70, .5)),
      layer('Night', flat(0, 0, W, H, '#141826', opacity='.22')),
    ]

DEFS = '<radialGradient id="glow"><stop offset="0" stop-color="#ffd98a" stop-opacity="0.9"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient><clipPath id="page"><rect width="1600" height="900"/></clipPath>'
def scene(i):
    name, f = L[i]
    parts = [g(f'{name} / {n}', p) for n, p in f()]
    return svg(W, H, g(name, *parts).replace('<g id=', '<g clip-path="url(#page)" id=', 1), defs=DEFS)

if __name__ == '__main__':
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'locations'); os.makedirs(out, exist_ok=True)
    for n, i in enumerate(L): open(os.path.join(out, f'{n+1:02d}-{i}.svg'), 'w', encoding='utf8', newline='\n').write(scene(i))
    print(len(L))
