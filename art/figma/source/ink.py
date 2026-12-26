"""Small helpers for drawing flat, inked SVG with named layers. Only plain attributes, so Figma keeps everything editable."""
from html import escape
INK = '#2b211c'

def at(**k): return ''.join(f' {a.rstrip("_").replace("_", "-")}="{v}"' for a, v in k.items() if v is not None)
def path(d, fill='none', stroke=INK, w=4, **k):
    s = at(stroke=stroke, stroke_width=w, stroke_linejoin='round', stroke_linecap='round') if stroke else ''
    return f'<path d="{d}"{at(fill=fill)}{s}{at(**k)}/>'
def line(d, w=4, stroke=INK, **k): return path(d, 'none', stroke, w, **k)
def rect(x, y, w, h, fill, r=0, stroke=INK, sw=4, **k):
    s = at(stroke=stroke, stroke_width=sw) if stroke else ''
    return f'<rect{at(x=x, y=y, width=w, height=h, rx=r or None, fill=fill)}{s}{at(**k)}/>'
def flat(x, y, w, h, fill, r=0, **k): return rect(x, y, w, h, fill, r, None, **k)
def oval(x, y, rx, ry, fill, stroke=INK, sw=4, **k):
    s = at(stroke=stroke, stroke_width=sw) if stroke else ''
    return f'<ellipse{at(cx=x, cy=y, rx=rx, ry=ry, fill=fill)}{s}{at(**k)}/>'
def g(name, *parts, t=None): return f'<g id="{escape(name, quote=True)}"{at(transform=t)}>{"".join(parts)}</g>'
def text(x, y, s, size=20, fill=INK, anchor='middle', weight='700', **k):
    return f'<text{at(x=x, y=y, font_size=size, fill=fill, text_anchor=anchor, font_weight=weight, font_family="Gelasio", **k)}>{escape(s)}</text>'
def limb(d, w, color):
    """A thick line with an ink edge: an arm or a leg that can still be bent in Figma."""
    return line(d, w + 7) + line(d, w, color)
def shade(hexa, f):
    c = [int(hexa[i:i + 2], 16) for i in (1, 3, 5)]
    c = [round(v * f) if f <= 1 else round(v + (255 - v) * (f - 1)) for v in c]
    return '#%02x%02x%02x' % tuple(min(255, max(0, v)) for v in c)
def svg(w, h, *parts, defs=''):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{"<defs>" + defs + "</defs>" if defs else ""}{"".join(parts)}</svg>'

def piece(kind, x, y, s=1, white=True):
    """A chess piece standing on (x, y), about 40 tall at scale 1."""
    f = '#f3ead8' if white else '#3a2f29'
    e = INK if white else '#8d7a68'
    base = 'M-11 0h22l-3-6h-16z'
    body = {
        'p': 'M-6-6l3-12h6l3 12zM0-18a6 6 0 1 0-.1 0z',
        'r': 'M-8-6l2-18h12l2 18zM-9-24v-9h5v3h3v-3h3v3h3v-3h4v9z',
        'n': 'M-8-6c0-10 4-12 3-18l-7 4-2-4 8-12 3-4 2 4c8 3 9 16 7 30z',
        'b': 'M-7-6l4-14h6l4 14zM0-40c7 7 8 14 3 20h-6c-5-6-4-13 3-20z',
        'q': 'M-8-6l3-20h10l3 20zM-6-26l-5-14 6 5 5-8 5 8 6-5-5 14z',
        'k': 'M-8-6l3-22h10l3 22zM-7-28l-2-9h18l-2 9zM-2-37v-5h-4v-4h4v-5h4v5h4v4h-4v5z',
    }[kind]
    return f'<g transform="translate({x} {y}) scale({s})">{path(body, f, e, 2.5)}{path(base, f, e, 2.5)}</g>'
