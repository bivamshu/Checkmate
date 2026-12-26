from ink import *
EXPR = ['Calm', 'Happy', 'Sad', 'Thinking', 'Surprised', 'Angry']

# style, skin, hair colour, body and what they carry. h = height, b = build.
C = {
 'Sam': dict(skin='#dfa985', hair='#4a3527', hs='fringe', h=.96, b=.88, top='jacket', tc='#7b8087', under='#d8d2c4', legs='#3f4a5c', shoes='#e4dfd3', prop='book'),
 'Mike': dict(skin='#e8b892', hair='#7a4a26', hs='mess', h=1.0, b=.98, top='hoodie', tc='#5a7d5a', under='#e8dcc4', legs='#4a5568', shoes='#a63f35', extra=['ears', 'lanyard'], prop='clipboard'),
 'Gared': dict(skin='#dcae8a', hair='#8d8378', hs='short', h=1.06, b=1.06, top='cardigan', tc='#8a5a44', under='#e8dcc4', legs='#5a5348', shoes='#4a3425', extra=['old', 'stubble'], prop='breadbag'),
 'Mary': dict(skin='#c98f68', hair='#3b2a24', hs='tied', h=.95, b=.86, top='shirt', tc='#7c4a5c', under='#7c4a5c', legs='#38404f', shoes='#6b4433', extra=['pin', 'lashes', 'tape'], prop='shears'),
 'Mary (after Episode 19)': dict(skin='#c98f68', hair='#3b2a24', hs='crop', h=.95, b=.86, top='jacket', tc='#7c4a5c', under='#e4d6b8', legs='#38404f', shoes='#6b4433', extra=['pin', 'lashes', 'rucksack'], prop='paper'),
 'Jason': dict(skin='#a86f48', hair='#1f1b1b', hs='neat', h=1.08, b=.92, top='jumper', tc='#26344f', under='#dfe3e8', legs='#2f3238', shoes='#2b2623', prop='tub'),
 'Viktor': dict(skin='#d9b59b', hair='#9a9a9c', hs='slick', h=1.09, b=1.0, top='suit', tc='#5f636c', under='#eeece6', legs='#5f636c', shoes='#231d1a', extra=['old', 'tie-grey'], prop='piece'),
 'Mr. Okoro': dict(skin='#7a4d33', hair='#b9b2a8', hs='crop', h=1.0, b=1.08, top='waistcoat', tc='#6a5a3f', under='#e9e4d6', legs='#4a4438', shoes='#33261e', extra=['old', 'cordglasses', 'badge'], prop='bell'),
 'Len': dict(skin='#e2b497', hair='#d8d4cc', hs='bald', h=.97, b=1.1, top='jacket', tc='#4b5a68', under='#cdbf9f', legs='#5e584c', shoes='#3a2b22', extra=['old', 'moustache'], prop='stick'),
 'Moira': dict(skin='#e6bfa0', hair='#a9a29b', hs='bun', h=.9, b=1.08, top='coat', tc='#5f6b4a', under='#d9a441', legs='#6b5a4d', shoes='#4b5a3a', extra=['old', 'lashes'], prop='knitting'),
 'Wilf': dict(skin='#f0c6a0', hair='#d9a54a', hs='mess', h=.66, b=1.0, top='jumper', tc='#c2553f', under='#e8dcc4', legs='#4a5a78', shoes='#e4dfd3', extra=['child', 'jam'], prop='cushion'),
 'Priya': dict(skin='#8f5b3a', hair='#1e1716', hs='plaits', h=.68, b=.95, top='jumper', tc='#3d7c7a', under='#e8dcc4', legs='#3a3f52', shoes='#d9a441', extra=['child', 'lashes'], prop='queen'),
 'The boy with the cold': dict(skin='#f1cbb0', hair='#b5532c', hs='short', h=.86, b=.86, top='hoodie', tc='#6a7fa0', under='#e4dfd3', legs='#4a4a52', shoes='#5a7d5a', extra=['rednose', 'freckles'], prop='tissue'),
 'Colin': dict(skin='#e0ab88', hair='#6b5a4a', hs='bald', h=1.0, b=1.16, top='polo', tc='#d8a53a', under='#d8a53a', legs='#3d3f45', shoes='#231d1a', extra=['gloves', 'stubble'], prop='mop'),
 'The accountant': dict(skin='#d6a27c', hair='#4a3a30', hs='neat', h=1.02, b=.98, top='suit', tc='#59606b', under='#e8ecef', legs='#59606b', shoes='#2b2320', extra=['glasses', 'tie-red', 'pencils'], prop='case'),
 'The girl with the brick': dict(skin='#ecc3a6', hair='#c9c4d6', hs='long', h=.97, b=.86, top='jacket', tc='#4a3f66', under='#c98fa0', legs='#2c2933', shoes='#2c2933', extra=['lashes'], prop='brick'),
 'Ilse': dict(skin='#e9c7ae', hair='#e6e1d8', hs='bun', h=.93, b=.94, top='cardigan', tc='#3f5b73', under='#efe6d8', legs='#6c6470', shoes='#4b3b46', extra=['old', 'lashes', 'glasses', 'headglasses'], prop='paper'),
 'The man in the hat': dict(skin='#c9976f', hair='#6f675d', hs='hat', h=.99, b=.98, top='coat', tc='#6b5138', under='#a63f35', legs='#4a4238', shoes='#33261e', extra=['old', 'stubble', 'cuffs'], prop='jar'),
 'The man in the suit jacket': dict(skin='#dba98a', hair='#6d655d', hs='short', h=1.03, b=1.08, top='suit', tc='#6e5f4a', under='#dfe3e8', legs='#3f4450', shoes='#3a2b22', extra=['old'], prop='pen'),
 'The man in the fleece': dict(skin='#e3b08e', hair='#7d6a52', hs='short', h=1.02, b=1.14, top='hoodie', tc='#3f6b62', under='#c7bfae', legs='#6a624f', shoes='#4a3b2e', extra=['beard'], prop='flask'),
 'The girl in the cardigan': dict(skin='#e9bd98', hair='#a5632e', hs='long', h=.93, b=.86, top='cardigan', tc='#d08a4e', under='#f0e8d8', legs='#5c6478', shoes='#7c4a5c', extra=['lashes', 'freckles'], prop='pen'),
 "Mary's aunt": dict(skin='#b97f59', hair='#52423a', hs='bun', h=.94, b=1.08, top='apron', tc='#9a5a5f', under='#9a5a5f', legs='#4d4650', shoes='#33261e', extra=['old', 'lashes', 'tape'], prop='coat'),
 'Denise': dict(skin='#6f452e', hair='#241b18', hs='curly', h=.97, b=1.04, top='shirt', tc='#c98a2f', under='#c98a2f', legs='#3b3f4d', shoes='#33261e', extra=['lashes', 'lanyard'], prop='mug'),
 "Mike's nan": dict(skin='#edc4a4', hair='#d9d5d0', hs='curly', h=.86, b=1.04, top='apron', tc='#6f86a0', under='#6f86a0', legs='#8a7a78', shoes='#8a5a44', extra=['old', 'lashes', 'glasses'], prop='whisk'),
}

HAIR = {
 'short': ('', 'M-47-10C-55-64-28-88 2-86C36-86 55-62 47-10C43-24 41-34 35-43C14-34-14-36-32-46C-39-36-43-26-47-10Z'),
 'fringe': ('', 'M-48-4C-58-62-30-90 2-88C38-88 57-60 48-4C45-18 42-28 38-34L22-20L16-36L2-16L-8-36L-22-18L-32-36C-40-28-45-18-48-4Z'),
 'mess': ('', 'M-49-6C-60-36-58-62-41-74L-46-92L-24-84L-14-102L3-88L21-101L27-84L47-88L43-70C59-56 59-30 49-6C45-22 41-30 37-38L25-28L19-44L4-30L-5-46L-18-30L-26-46L-37-30C-42-24-46-16-49-6Z'),
 'neat': ('', 'M-47-14C-53-64-28-87 2-87C37-87 53-60 47-14C44-30 41-40 36-48C10-40-12-46-25-62C-30-46-40-32-47-14Z'),
 'slick': ('', 'M-46-18C-52-66-26-86 4-86C38-86 53-62 46-18C43-36 36-52 20-58C-4-64-26-58-34-46C-40-38-43-28-46-18Z'),
 'tied': ('M26-62C74-96 100-46 80-4C74 14 66 26 58 32C66-2 60-34 32-44Z', 'M-47-10C-55-66-26-86 2-86C34-86 54-64 47-10C43-34 34-48 18-54C-2-48-26-46-34-36C-41-28-44-20-47-10Z'),
 'crop': ('', 'M-46-18C-50-62-28-80 0-80C28-80 50-62 46-18C43-34 38-44 30-48L18-43L8-51L-4-43L-15-51L-27-43C-37-40-43-30-46-18Z'),
 'bald': ('', 'M-47 2C-56-8-55-30-45-40C-45-28-43-20-40-12ZM47 2C56-8 55-30 45-40C45-28 43-20 40-12Z'),
 'bun': ('M0-114a24 22 0 1 0 .1 0z', 'M-47-8C-54-64-28-86 0-86C28-86 54-64 47-8C42-36 26-52 0-54C-26-52-42-36-47-8Z'),
 'plaits': ('', 'M-47-6C-54-66-28-86 0-86C28-86 54-66 47-6C42-34 24-48 0-62C-24-48-42-34-47-6Z'),
 'long': ('M-48-20C-62-70-30-94 0-94C30-94 62-70 48-20C62 24 62 58 54 84C30 92-30 92-54 84C-62 58-62 24-48-20Z', 'M-48 4C-58-60-30-88 0-88C30-88 58-60 48 4C44-30 24-44 6-66C-8-44-42-32-48 4Z'),
 'curly': ('M-40 10a22 22 0 0 1-16-36a24 24 0 0 1 8-38a26 26 0 0 1 32-28a26 26 0 0 1 34 0a26 26 0 0 1 32 28a24 24 0 0 1 8 38a22 22 0 0 1-16 36z', 'M-46-10a14 14 0 0 1 2-28a16 16 0 0 1 20-20a18 18 0 0 1 28-6a18 18 0 0 1 26 10a16 16 0 0 1 14 20a14 14 0 0 1 2 24C40-30 30-38 18-38C0-30-30-42-46-10Z'),
 'hat': ('', 'M-47 0C-52-12-50-30-46-40H46C50-30 52-12 47 0C44-10 43-20 41-28H-41C-43-20-44-10-47 0Z'),
}
BROW = {'Calm': ('M-30-22q10-6 20 0', 'M10-22q10-6 20 0'), 'Happy': ('M-31-26q11-9 21-1', 'M10-27q11-8 21 1'), 'Sad': ('M-31-17q9-9 20-11', 'M11-28q11 2 20 11'),
        'Thinking': ('M-30-19q10-3 20 1', 'M10-28q10-8 21-2'), 'Surprised': ('M-31-32q11-10 21-2', 'M10-34q10-8 21 2'), 'Angry': ('M-31-28q11 2 21 11', 'M10-17q10-9 21-11')}
MOUTH = {'Calm': 'M-11 34q11 3 22 0', 'Sad': 'M-12 39q12-10 24 0', 'Thinking': 'M-8 36q9-5 18 1', 'Angry': 'M-13 38q13-7 26 0'}

def head(c, e, who, part='all'):
    """part is 'back' for hair that hangs behind the body, 'front' for the rest, or 'all'."""
    x = c.get('extra', []); skin = c['skin']; dark = shade(skin, .8); child = 'child' in x
    back, front = HAIR[c['hs']]
    o = []
    o.append(g(f'{who} Hair back', path(back, shade(c['hair'], .85)) if back else '',
      *([path(f'M{s*44}-6q{s*16} 14 {s*4} 26q{s*14} 12 {s*2} 24q{s*12} 12 0 26l{-s*10} 0q{-s*8}-40 {s*2}-76z', c['hair']) + oval(s*46, 68, 8, 6, '#d9a441', sw=3) for s in (-1, 1)] if c['hs'] == 'plaits' else [])) if back or c['hs'] == 'plaits' else '')
    if part == 'back': return ''.join(o)
    if part == 'front' and c['hs'] != 'plaits': o = []
    ear = 1.45 if 'ears' in x else 1
    o.append(g(f'{who} Ears', *[oval(s * (46 + 3 * ear), -2, 9 * ear, 12 * ear, skin) + line(f'M{s*(47+3*ear)} -7q{s*5} 4 0 10', 2.5, dark) for s in (-1, 1)]))
    jaw = 'M-45-20C-47-74 47-74 45-20C46 22 34 46 16 58Q0 66-16 58C-34 46-46 22-45-20Z' if not child else 'M-46-16C-48-72 48-72 46-16C48 26 32 52 14 57Q0 61-14 57C-32 52-48 26-46-16Z'
    o.append(g(f'{who} Face', path(jaw, skin), flat(-34, 14, 18, 9, '#d9705a', 5, opacity='.28'), flat(16, 14, 18, 9, '#d9705a', 5, opacity='.28')))
    if 'stubble' in x: o.append(path('M-41 14C-34 44-22 58 0 61C22 58 34 44 41 14C30 28 20 24 0 24C-20 24-30 28-41 14Z', c['hair'], None, opacity='.28'))
    if 'beard' in x: o.append(g(f'{who} Beard', path('M-45-4C-46 40-30 70 0 72C30 70 46 40 45-4C36 18 24 20 12 22Q0 18-12 22C-24 20-36 18-45-4Z', c['hair'])))
    if 'old' in x: o.append(g(f'{who} Lines', line('M-26 6q7 5 15 1M26 6q-7 5-15 1M-18 22q-5 6-5 13M18 22q5 6 5 13', 2.5, dark), line('M-16-46q16-5 32 0', 2.5, dark) if c['hs'] in ('bald',) else ''))
    if 'freckles' in x: o.append(g(f'{who} Freckles', *[oval(a, b, 1.8, 1.8, '#b0673e', None) for a, b in ((-28, 10), (-22, 14), (-16, 10), (28, 10), (22, 14), (16, 10))]))
    # eyes
    dx = {'Thinking': 5}.get(e, 0); dy = {'Thinking': -4, 'Sad': 3}.get(e, 0); eyes = []
    for s in (-1, 1):
        if e == 'Happy': eyes.append(line(f'M{s*20-9}-3q9-12 18 0', 4.5)); continue
        big = {'Surprised': 1.3, 'Angry': .8}.get(e, 1)
        eyes.append(oval(s * 20, -5, 9.5, 9 * big, '#fbf7ef', sw=3) + oval(s * 20 + dx, -4 + dy, 5, 5.6, INK, None) + oval(s * 20 + dx + 1.8, -6 + dy, 1.7, 1.7, '#fff', None))
        if e in ('Sad', 'Calm') and 'old' in x: eyes.append(path(f'M{s*20-11}-7q11-11 22 0q-11-3-22 0z', skin, INK, 2.5))
        if 'lashes' in x: eyes.append(line(f'M{s*28}-11l{s*7}-5M{s*30}-6l{s*7}-2', 3))
    o.append(g(f'{who} Eyes', *eyes))
    o.append(g(f'{who} Brows', *[line(d, 5.5 if c['hs'] != 'bun' else 4, shade(c['hair'], .75)) for d in BROW[e]]))
    o.append(g(f'{who} Nose', line('M1 0q-10 14-5 17q5 3 10-1', 3.5), oval(0, 13, 11, 8, '#d5604c', None, opacity='.6') if 'rednose' in x else ''))
    if e == 'Happy': m = path('M-17 30q17 5 34 0q-3 19-17 19t-17-19z', '#7c2f2c') + path('M-14 32q14 4 28 0l-2 5q-12 3-24 0z', '#fbf7ef', None)
    elif e == 'Surprised': m = oval(0, 38, 7, 9, '#7c2f2c')
    else: m = line(MOUTH[e], 4.5)
    o.append(g(f'{who} Mouth', m, *([oval(17, 40, 5, 3.5, '#a63f35', None), oval(-14, 45, 3, 2.5, '#a63f35', None)] if 'jam' in x else [])))
    if 'moustache' in x: o.append(g(f'{who} Moustache', path('M0 22C-10 18-22 22-27 32C-16 34-6 32 0 28C6 32 16 34 27 32C22 22 10 18 0 22Z', c['hair'])))
    o.append(g(f'{who} Hair', path(front, c['hair']), line('M-24-70q14-9 32-7', 4, shade(c['hair'], 1.25)) if c['hs'] not in ('bald', 'hat', 'mess') else ''))
    if c['hs'] == 'hat': o.append(g(f'{who} Hat', path('M-42-40C-46-80-34-94-18-92Q0-84 18-92C34-94 46-80 42-40Z', '#5a4634'), path('M-43-52H43V-38H-43Z', '#2f241c'), path('M-70-34C-40-50 40-50 70-34C44-22-44-22-70-34Z', '#5a4634')))
    if 'pin' in x: o.append(g(f'{who} Pin in mouth', line('M6 36l24 5', 2.5, '#c9ced2'), oval(31, 41, 3.5, 3.5, '#a63f35', sw=2)))
    if 'glasses' in x: o.append(g(f'{who} Glasses', *[oval(s*20, -4, 15, 14, '#ffffff', sw=3.5, fill_opacity='.15') for s in (-1, 1)], line('M-5-6q5-4 10 0M-35-6l-10-3M35-6l10-3', 3.5)))
    if 'headglasses' in x: o.append(g(f'{who} Spare glasses', *[oval(s*20, -66, 15, 12, '#dfe9ee', sw=3.5, fill_opacity='.6') for s in (-1, 1)], line('M-5-68q5-4 10 0', 3.5)))
    return ''.join(o)

def torso(c, who, b, H=176):
    """Neck, body and clothes. The origin is the base of the neck."""
    t, tc, un = c['top'], c['tc'], c['under']; x = c.get('extra', []); d = shade(tc, .8)
    sh, w = 62 * b, 50 * b
    o = [path(f'M-15-34h30v40q-15 14-30 0z', shade(c['skin'], .86))]
    B = f'M-18 0C-34 4-{sh-8} 6-{sh} 24L-{w} {H}Q0 {H+10} {w} {H}L{sh} 24C{sh-8} 6 34 4 18 0Q0 16-18 0Z'
    if t in ('jacket', 'cardigan', 'coat', 'suit', 'waistcoat'):
        o.append(path(B, un))
        if t in ('suit', 'waistcoat', 'cardigan') and 'tie-grey' not in x and 'tie-red' not in x: o.append(line(f'M0 14V{H}', 2.5) + ''.join(oval(0, y, 2.5, 2.5, INK, None) for y in range(34, H, 28)))
        for n, col in (('tie-grey', '#8b2f38'), ('tie-red', '#9c4238')):
            if n in x: o.append(path('M-8 10h16l-4 12 9 74-13 14-13-14 9-74z', col))
        if t == 'suit' or t == 'coat': o.append(path('M-18 0L0 22L-14 30ZM18 0L0 22L14 30Z', un))
        gap = {'waistcoat': 14, 'suit': 26, 'cardigan': 20}.get(t, 22)
        for s in (-1, 1):
            L = H + (44 if t == 'coat' else 0); ww = w + (8 if t == 'coat' else 0)
            o.append(path(f'M{s*18} 0C{s*34} 4 {s*(sh-8)} 6 {s*sh} 24L{s*ww} {L}Q{s*30} {L+6} {s*8} {L+2}L{s*gap*.6:.0f} 96Q{s*gap} 40 {s*18} 0Z', tc))
            if t in ('suit', 'coat'): o.append(path(f'M{s*18} 0L{s*36} 22L{s*28} 34L{s*36} 42L{s*9} 92Q{s*22} 40 {s*18} 0Z', shade(tc, 1.12)))
            if t == 'jacket': o.append(path(f'M{s*16}-8L{s*36} 6L{s*26} 26L{s*16} 6Z', shade(tc, 1.15)) + line(f'M{s*20} {H-46}l{s*20} 8', 3.5, d))
            if t in ('cardigan', 'coat', 'suit'): o.append(line(f'M{s*20} {H-34}h{s*24}', 3.5, d))
        if t == 'jacket': o.append(line(f'M-13 {H-62}L-9 {H-4}', 2.5, '#cfd3d6'))
        if t == 'cardigan': o.append(''.join(oval(-13, y, 4, 4, '#5f3a2a', sw=2) for y in (100, 126, 152)))
    else:
        o.append(path(B, tc))
        if t == 'hoodie': o += [path('M-30-4Q0 34 30-4Q40 18 16 32Q0 40-16 32Q-40 18-30-4Z', d), line('M-8 32v26M8 32v22', 3.5, '#efe6d8'), path(f'M-28 {H-54}h56l10 40h-76z', d)]
        if t == 'jumper': o += [path('M-18 0Q0 18 18 0L22 8Q0 28-22 8Z', d), line(f'M-{w-2} {H-12}Q0 {H-2} {w-2} {H-12}', 3.5, d)]
        if t in ('shirt', 'polo'): o += [path('M-18-4L0 18L-20 26L-30 4ZM18-4L0 18L20 26L30 4Z', shade(tc, 1.15)), line(f'M0 18V{H if t=="shirt" else 60}', 3, d)] + [oval(0, y, 3, 3, '#efe6d8', sw=2) for y in range(38, (H if t == 'shirt' else 60), 30)]
        if t == 'apron': o += [path('M-18 0Q0 16 18 0L24 8Q0 26-24 8Z', shade(tc, 1.2)), path(f'M-26 40h52l{w-28} 50v{H-60}q-{w-2} 10-{2*w-4} 0v-{H-60}z', '#ece2cc'), line('M-26 40L-20 4M26 40L20 4', 5, '#ece2cc'), rect(-22, 108, 44, 34, '#e0d3b6', 4, sw=3)]
    if 'lanyard' in x: o.append(line('M-16 2L0 78L16 2', 4, '#3f6f9a') + rect(-17, 78, 34, 24, '#f5f1e8', 3, sw=3) + (text(0, 95, 'MANGER', 7.5) if who.startswith('Mike') else line('M-10 88h20M-10 94h14', 2)))
    if 'badge' in x: o.append(rect(22, 44, 30, 16, '#f5f1e8', 2, sw=2.5) + text(37, 55, 'ARBITER', 5.5))
    if 'cordglasses' in x: o.append(line('M-16 0Q-14 44 0 62Q14 44 16 0', 2.5, '#2b211c') + oval(-10, 68, 9, 8, '#dfe9ee', sw=3) + oval(11, 68, 9, 8, '#dfe9ee', sw=3))
    if 'tape' in x: o.append(line('M-22 0Q-32 50-26 100M22 0Q32 44 28 84', 8) + line('M-22 0Q-32 50-26 100M22 0Q32 44 28 84', 4.5, '#e9d04f'))
    if 'pencils' in x: o.append(''.join(line(f'M{26+i*6} 62v-18', 4, col) for i, col in enumerate(('#d9a441', '#a63f35', '#5a7d5a', '#54677a'))) + path('M22 60h28v22h-28z', shade(tc, .9), w=3))
    return g(f'{who} Body', *o)

def prop(p):
    """What they are holding, drawn around the hand."""
    return {
     'book': rect(-28, -22, 48, 60, '#a63f35', 3) + rect(-18, -10, 28, 14, '#f0e3c4', 1, sw=2.5) + text(-4, 1, 'MATHS', 8),
     'clipboard': rect(-34, -34, 56, 74, '#b98a55', 3) + rect(-28, -22, 44, 56, '#f5f1e8', 1, sw=2.5) + rect(-16, -40, 20, 12, '#9aa0a5', 2, sw=3) + line('M-20-8h28M-20 4h28M-20 16h20', 2.5, '#54677a'),
     'breadbag': path('M-26 4C-34 50-20 66 4 66S38 48 28 4Q2 14-26 4Z', '#e7ded0', fill_opacity='.9') + oval(-8, 42, 14, 11, '#c98f4e', sw=3) + oval(14, 46, 14, 11, '#d49b58', sw=3) + oval(3, 26, 14, 10, '#d9a563', sw=3) + path('M-14-6l14 10 16-10-8 14h-14z', '#e7ded0', w=3),
     'shears': line('M0-6L20-52M4-6L-10-54', 9) + line('M0-6L20-52M4-6L-10-54', 5, '#c3c9cd') + oval(-8, 10, 11, 14, 'none', '#2b211c', 6) + oval(14, 10, 11, 14, 'none', '#2b211c', 6),
     'paper': path('M-24-40l50 6-8 62-48-6z', '#f0dc8c') + line('M-14-26l32 4M-16-14l32 4M-17-2l22 3', 2.5, '#6b5a4d'),
     'tub': path('M-34-16h68l-6 50h-56z', '#dfe5ea') + rect(-38, -26, 76, 12, '#54677a', 4) + rect(-28, -6, 56, 26, '#f5f1e8', 2, sw=2.5) + text(0, 5, 'FURTHER', 9) + text(0, 15, 'MATHS', 9),
     'piece': piece('b', 2, 2, 1.1, False),
     'bell': path('M-24 6C-22-26 22-26 24 6Z', '#d9a441') + rect(-28, 4, 56, 9, '#6b4b33', 3) + oval(0, -24, 6, 5, '#e9c36a', sw=3),
     'stick': line('M4-10V150', 12) + line('M4-10V150', 7, '#8a6242') + line('M4-10C4-34-30-34-30-12', 13) + line('M4-10C4-34-30-34-30-12', 8, '#8a6242'),
     'knitting': path('M-38 2h64v46q-32 12-64 0z', '#c2553f') + line('M-34 14q30 8 58 0M-34 28q30 8 58 0', 3, '#94392a') + line('M-52-22L16 6M44-26L-20 6', 7) + line('M-52-22L16 6M44-26L-20 6', 3.5, '#d9dde0'),
     'cushion': path('M-46-14Q-4-26 40-14Q50 10 40 34Q-4 46-46 34Q-56 10-46-14Z', '#5a7d9a') + line('M-30-6l56 34M26-6l-56 34', 3, '#3f5b73'),
     'queen': piece('q', 0, 8, 1.3),
     'tissue': path('M-20-4l12-24 14 8 18-10 4 28-14 14h-26z', '#fbf9f4'),
     'mop': line('M0-150V190', 12) + line('M0-150V190', 7, '#b98a55') + path('M-34 186h68l8 44q-10-8-18 2q-10-10-22 0q-12-10-24 0q-8-10-20-2z', '#ddd6c6'),
     'case': rect(-46, 10, 92, 62, '#5f432e', 6) + line('M-14 10V-2h28V10', 6) + line('M-46 36h92', 4) + rect(-7, 30, 14, 12, '#d9a441', 2, sw=3),
     'brick': path('M-40-14l14-12h70l-12 12z', '#c9705a') + rect(-40, -14, 72, 34, '#a9523e', 1) + path('M32-14l12-12v32l-12 14z', '#8a3f2e') + line('M-28-4h20M4 8h18', 3, '#8a3f2e'),
     'jar': path('M-26-24h52q8 8 8 20v32q0 10-10 10h-48q-10 0-10-10v-32q0-12 8-20z', '#cfe0e2', fill_opacity='.75') + rect(-26, -36, 52, 13, '#8a6242', 3) + ''.join(oval(a, b, 7, 5, '#d9a441', sw=2.5) for a, b in ((-18, 30), (0, 30), (17, 29), (-8, 21), (10, 20), (-20, 18))),
     'pen': line('M-6 16L16-30', 9) + line('M-6 16L16-30', 5, '#3f5b8a'),
     'flask': rect(-16, -36, 34, 76, '#7d2f2a', 6) + rect(-14, -54, 30, 20, '#d9dde0', 4) + line('M-16-16h34', 4, '#d9a441'),
     'coat': path('M-40-40q30-22 66 0l8 124q-40 14-82 0z', '#6e7f8a') + line('M-6-46v128', 3) + path('M-24-46L-6-22L10-48', '#8b9ba5', w=3.5),
     'mug': rect(-24, -24, 40, 44, '#e8dcc4', 5) + line('M16-14q18 2 14 14t-14 10', 7) + line('M16-14q18 2 14 14t-14 10', 2.5, '#e8dcc4') + line('M-12-36q-6-8 0-16M4-36q-6-8 0-16', 3, '#a99b88'),
     'whisk': line('M0 20V-10', 10) + line('M0 20V-10', 6, '#8a6242') + line('M0-10C-30-40-18-72 0-72S30-40 0-10M0-10C-12-40-8-72 0-72S12-40 0-10', 3.5, '#8c9296'),
    }[p]

def standing(c, who):
    b, h = c['b'], c['h']; x = c.get('extra', []); t = c['top']
    sl = c['under'] if t == 'waistcoat' else c['tc']; hand = '#e9d04f' if 'gloves' in x else c['skin']
    short = t in ('polo', 'apron')
    sh = 54 * b; legs = c['legs']; H = 176
    def arm(s, d, hx, hy, name, extra=''):
        body = limb(d, 27 if not short else 22, sl if not short else c['skin'])
        if short: body += limb(f'M{s*sh:.0f} 26l{s*8} 44', 29, sl)
        if 'cuffs' in x: body += line(f'M{hx-9} {hy-15}h18', 6, '#b9a78f')
        return g(f'{who} {name}', body, extra, oval(hx, hy, 14, 15, hand, sw=4))
    foot = 398
    leg = lambda s: limb(f'M{s*24*b:.0f} {H-6}L{s*25*b:.0f} {foot-22}', 34 * b, legs) + path(f'M{s*25*b-17:.0f} {foot-14}h34v14q{0 if s<0 else 14} 8 {0 if s<0 else 6} 14h-{40 if s>0 else 34}q-{16 if s<0 else 0} 0-{14 if s<0 else 0}-10q0-8 {14 if s<0 else 0}-10z', c['shoes'])
    hx, hy = 88 * b, 118
    long = c['prop'] in ('stick', 'mop')
    parts = [
      g(f'{who} Rucksack', path('M-58 14Q-74 90-60 150H60Q74 90 58 14Q0-14-58 14Z', '#6a7fa0')) if 'rucksack' in x else '',
      g(f'{who} Hair behind', head(c, 'Calm', who + ' Standing', 'back') if c['hs'] != 'plaits' else '', t='translate(0 -62) scale(.86)'),
      g(f'{who} Legs', leg(-1), leg(1)),
      torso(c, who, b, H),
      arm(-1, f'M-{sh:.0f} 32C-{sh+20:.0f} 80-{sh+22:.0f} 110-{sh+14:.0f} 168', -(sh + 13), 184, 'Arm left'),
      arm(1, f'M{sh:.0f} 32C{sh+30:.0f} 76 {sh+34:.0f} 104 {hx:.0f} {hy-8 if not long else 100}', hx, hy, 'Arm right', g(f'{who} Holding', prop(c['prop']), t=f'translate({hx:.0f} {hy})')),
      g(f'{who} Head', head(c, 'Calm', who + ' Standing', 'front'), t='translate(0 -62) scale(.86)' if 'child' not in x else 'translate(0 -66) scale(1.02)'),
    ]
    return g(f'{who} / Standing', *parts, t=f'translate(235 {852 - (foot + 16) * 1.27 * h:.0f}) scale({1.27*h:.3f})')

def playing(c, who):
    """Behind a board, chin on one hand, the other over a piece."""
    b = c['b']; x = c.get('extra', []); t = c['top']; sl = c['under'] if t == 'waistcoat' else c['tc']; hand = '#e9d04f' if 'gloves' in x else c['skin']
    s = 54 * b; kid = 'child' in x; k = .84 if kid else 1
    if t in ('polo', 'apron'): sl2, wd = c['skin'], 22
    else: sl2, wd = sl, 27
    up = 0 if not kid else 34
    table = g(f'{who} Table and board',
      path('M-210 176H210L236 214H-236Z', '#9a6d49'), path('M-236 214H236V238H-236Z', '#7a5438'),
      path('M-88 180H88L100 206H-100Z', '#5b4230'), path('M-80 183H80L89 203H-89Z', '#e3cfa8'),
      *[path(f'M{-80+i*40-(i-2)*0} 183h20l{(i-2)*1:.0f} 10h-20z', '#a97c55', None) for i in range(4)],
      piece('r', -78, 200, .95), piece('p', -50, 202, .95), piece('n', -22, 200, .95), piece('p', 8, 203, .95, False), piece('q', 34, 199, .95, False), piece('k', 76, 200, .95, False))
    ex = 104
    parts = [
      g(f'{who} Playing hair behind', head(c, 'Thinking', who + ' Playing', 'back') if c['hs'] != 'plaits' else '', t=f'translate(0 {-62+up:.0f}) scale({.86 if not kid else .84})'),
      g(f'{who} Playing body', torso(c, who + ' Playing', b, 186), t=f'translate(0 {up*.6:.0f}) scale({k})'),
      g(f'{who} Playing head', head(c, 'Thinking', who + ' Playing', 'front'), t=f'translate(0 {-62+up:.0f}) scale({.86 if not kid else .84})'),
      g(f'{who} Far arm', limb(f'M-{s*k:.0f} {36+up*.6:.0f}L-{ex} 152L-38 {10+up:.0f}', wd, sl2), oval(-34, 0 + up, 15, 14, hand)),
      table,
      g(f'{who} Near arm', limb(f'M{s*k:.0f} {36+up*.6:.0f}Q{ex+16} 90 {ex} 140Q80 160 48 158', wd, sl2), oval(38, 158, 15, 13, hand)),
    ]
    return g(f'{who} / Playing', *parts, t='translate(720 400) scale(1.18)')

def sheet(who):
    c = C[who]; paper = '#efe6d8'
    bg = g(f'{who} / Paper', flat(0, 0, 1600, 900, paper), flat(0, 0, 1600, 84, c['tc'] if c['tc'] != paper else INK), text(48, 57, who, 40, '#fff8ea', 'start'), flat(40, 846, 400, 10, '#d3c6b0', 5))
    faces = []
    for i, e in enumerate(EXPR):
        X, Y = 1120 + (i % 2) * 300, 212 + (i // 2) * 262
        faces.append(g(f'{who} / Face / {e}', f'<g transform="translate({X} {Y}) scale(1.12)">{path("M-14 48h28v26q-14 10-28 0z", shade(c["skin"], .86))}{head(c, e, who + " " + e)}</g>', text(X, Y + 122, e, 20, '#7a6a58', weight='400')))
    return svg(1600, 900, bg, standing(c, who), playing(c, who), *faces)

if __name__ == '__main__':
    import os, re
    out = os.path.join(os.path.dirname(__file__), '..', 'characters'); os.makedirs(out, exist_ok=True)
    for i, who in enumerate(C):
        name = f'{i+1:02d}-' + re.sub(r'[^a-z0-9]+', '-', who.lower()).strip('-') + '.svg'
        open(os.path.join(out, name), 'w', encoding='utf8', newline='\n').write(sheet(who))
    print(len(C))
