# 아이콘 그리기: 흰 벽에 검은 기와를 얹은 창고(藏)
# 주의: 지금 icons/ 는 3D 클레이 그림으로 바꿨다. 이 스크립트를 다시 돌리면 옛 그림으로 덮인다.
from PIL import Image, ImageDraw
import os
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'icons')
def make(size, scale):
    S = 1024
    im = Image.new('RGB', (S, S), (29, 34, 51)); d = ImageDraw.Draw(im)
    def P(x, y): return (S/2 + (x-512)*scale, S/2 + (y-512)*scale)
    def poly(pts, c): d.polygon([P(*p) for p in pts], fill=c)
    def rect(a, b, c): d.rectangle([P(*a), P(*b)], fill=c)
    rect((262, 440), (762, 800), (244, 240, 230))
    poly([(180, 440), (512, 190), (844, 440), (844, 486), (180, 486)], (239, 138, 106))
    poly([(262, 440), (512, 252), (762, 440)], (244, 240, 230))
    d.ellipse([P(478, 340), P(546, 408)], fill=(29, 34, 51))
    rect((430, 590), (594, 800), (29, 34, 51))
    rect((262, 738), (430, 800), (120, 128, 156)); rect((594, 738), (762, 800), (120, 128, 156))
    return im.resize((size, size), Image.LANCZOS)
for name, size, sc in [('icon-192', 192, 1.1), ('icon-512', 512, 1.1), ('maskable-512', 512, 0.9), ('apple-touch-icon', 180, 1.1)]:
    make(size, sc).save(os.path.join(out, name + '.png'))
