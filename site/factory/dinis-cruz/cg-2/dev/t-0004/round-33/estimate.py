"""Estimate the overlap of a centred count card with a sticky menu."""
import json
import gi
gi.require_version('Pango','1.0')
gi.require_version('PangoCairo','1.0')
from gi.repository import Pango, PangoCairo

layout = Pango.Layout.new(PangoCairo.FontMap.get_default().create_context())
def width(text, size):
    layout.set_font_description(Pango.FontDescription(f'DejaVu Sans {size}px'))
    layout.set_text(text, -1)
    return layout.get_pixel_size()[0]

sections = json.load(open('labels.json'))
assert len(sections) == 8 and all(0 < len(s['title']) <= 40 for s in sections)
# Two borders and 24px padding, plus the badge and 4px gap except on Today.
buttons = [26 + width(s['title'], 14) + (0 if s['id']=='today' else 4+width('0',12))
           for s in sections] + [26 + width('Admin',14)]
def rows(w, factor):
    used, lines = 0, 1
    for n in buttons:
        size = round(n*factor)
        if used and used + 6 + size > w - 32:
            lines += 1
            used = 0
        used += (6 if used else 0) + size
    return lines

# Conservative lower bound assuming every row is only 44px high.
for w,h in [(700,501),(701,500),(701,501),(720,540),(768,540),(800,600),(1366,768)]:
    for scale in [.9, 1, 1.1]:
        n = rows(w, scale)
        height = n * 50 + 15
        top = (h-76)/2 - 5
        sticky = w>700 and h>500
        gap = top - (height if sticky else 0)
        study = top - (height if sticky and height<=120 else 0)
        print(w,h,scale,n,height,gap,study)
        assert study >= 0
