"""Measure synthetic labels only. Pango line wrapping is a layout estimate."""
import sys,json,math,gi
gi.require_version('Pango','1.0')
gi.require_version('PangoCairo','1.0')
from gi.repository import Pango,PangoCairo
ctx=PangoCairo.FontMap.get_default().create_context()
layout=Pango.Layout.new(ctx)
layout.set_font_description(Pango.FontDescription('DejaVu Sans 14px'))
layout.set_wrap(Pango.WrapMode.WORD_CHAR)
# 32 drawer padding, 1 drawer border, 28 button padding, 2 button borders.
width=int(sys.argv[1])-63
layout.set_width(width*Pango.SCALE)
def height(text):
    layout.set_text(text,-1)
    return max(44,math.ceil(layout.get_line_count()*14*1.45+12))
print(json.dumps([height(text) for text in json.load(sys.stdin)]))
