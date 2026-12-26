import glob, os, sys
# Writes a page with every SVG in a folder, for looking them over.
f = sys.argv[1]; c = sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
s = ''.join(f'<img src="file:///{p.replace(os.sep, "/")}" style="width:{100/int(c)}%;display:block">' for p in sorted(glob.glob(os.path.join(here, '..', f, '*.svg'))))
open(sys.argv[3], 'w').write(f'<body style="margin:0;display:flex;flex-wrap:wrap">{s}</body>')
