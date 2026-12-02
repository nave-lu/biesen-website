#!/usr/bin/env python3
"""
Baut src/assets/fonts/archivo-breit.woff2: Archivo (Omnibus-Type, SIL OFL 1.1,
public/fonts/OFL-Archivo.txt) in der breiten Fassung für Überschriften, Überzeilen und Knöpfe.

  npm pack @fontsource-variable/archivo@5.3.0 && tar xzf fontsource-variable-archivo-5.3.0.tgz
  python3 -I scripts/fonts/archivo.py package/files/archivo-latin-wdth-normal.woff2

- Breite fest auf 125 (Expanded), Gewicht bleibt variabel 300–800, nur aufrecht.
- Subset wie bei Schibsted Grotesk: Basic Latin, Latin-1, „ “ ” ‚ ‘ ’ – — … €.
- Schmales geschütztes Leerzeichen (U+202F, französische Typografie) und geschützter
  Bindestrich (U+2011) fehlen in Archivo; sie werden auf Leerzeichen und Bindestrich gelegt.
- Ausweichschrift: Arial Bold (unter Linux Liberation Sans Bold) wird mit size-adjust auf die
  mittlere Breite von Archivo Expanded 700 gebracht, Ober- und Unterlänge passend dazu.
  Die Werte stehen am Ende in der Ausgabe und werden von Hand in src/styles/handwerk.css übernommen.
"""
import sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'src' / 'assets' / 'fonts' / 'archivo-breit.woff2'
ARIAL_BOLD = Path('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf')
PROBE = 'ELEKTRIKER IM NORDEN Neubau und Renovierung Photovoltaik Ladestationen Häufige Fragen 0123456789'

src = TTFont(sys.argv[1])
font = instancer.instantiateVariableFont(src, {'wdth': 125, 'wght': (300, 800)})

# fehlende Zeichen auf vorhandene Glyphen legen
for table in font['cmap'].tables:
    if table.isUnicode():
        if 0x0020 in table.cmap:
            table.cmap[0x202F] = table.cmap[0x0020]
        if 0x002D in table.cmap:
            table.cmap[0x2011] = table.cmap[0x002D]

opts = subset.Options()
opts.flavor = 'woff2'
opts.layout_features = ['kern', 'liga', 'tnum', 'case', 'ss01']
opts.name_IDs = ['*']
opts.notdef_outline = True
unicodes = list(range(0x20, 0x7F)) + list(range(0xA0, 0x100)) + [0x2011, 0x2013, 0x2014, 0x2018, 0x2019, 0x201A, 0x201C, 0x201D, 0x201E, 0x2026, 0x202F, 0x20AC]
sub = subset.Subsetter(opts)
sub.populate(unicodes=unicodes)
sub.subset(font)
font.flavor = 'woff2'
font.save(OUT)
print(f'{OUT.relative_to(ROOT)}: {OUT.stat().st_size} Bytes')

# Ausweichschrift vermessen (Archivo bei 700)
def breite(f: TTFont, text: str) -> float:
    cmap = f.getBestCmap()
    hmtx = f['hmtx']
    upm = f['head'].unitsPerEm
    return sum(hmtx[cmap[ord(c)]][0] for c in text if ord(c) in cmap) / upm

bold = instancer.instantiateVariableFont(TTFont(sys.argv[1]), {'wdth': 125, 'wght': 700})
arial = TTFont(ARIAL_BOLD)
size_adjust = breite(bold, PROBE) / breite(arial, PROBE)
os2 = bold['OS/2']
upm = bold['head'].unitsPerEm
asc = os2.sTypoAscender if os2.fsSelection & (1 << 7) else bold['hhea'].ascent
desc = abs(os2.sTypoDescender if os2.fsSelection & (1 << 7) else bold['hhea'].descent)
print(f'size-adjust: {size_adjust * 100:.2f}%')
print(f'ascent-override: {asc / upm / size_adjust * 100:.2f}%')
print(f'descent-override: {desc / upm / size_adjust * 100:.2f}%')
