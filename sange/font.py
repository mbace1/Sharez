#!/usr/bin/env python3
"""The brush: Yuji Syuku (SIL Open Font License, font/OFL.txt), cut down to what this game writes.
Run it again when a new character is written anywhere:  python3 sange/font.py YujiSyuku-Regular.ttf
Needs fonttools and brotli. The face: https://github.com/Kinutafontfactory/Yuji"""
import pathlib, sys
from fontTools import subset
from fontTools.ttLib import TTFont
here = pathlib.Path(__file__).parent
text = ''.join(p.read_text(encoding='utf8') for p in [*here.glob('*.js'), *here.glob('*.html')])
want = {c for c in text if 0x3000 <= ord(c) <= 0x9fff} | {chr(i) for i in range(32, 127)} | set('’‘“”·—–…×〇一二三四五六七八九十第人壱弐参')
f = TTFont(sys.argv[1]); o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'vert', 'palt']; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in want]); s.subset(f); (here / 'font').mkdir(exist_ok=True); subset.save_font(f, here / 'font' / 'yuji.woff2', o)
print(len(want), 'characters', (here / 'font' / 'yuji.woff2').stat().st_size, 'bytes; not in the face:', ''.join(sorted(c for c in want if ord(c) not in TTFont(sys.argv[1]).getBestCmap())))
