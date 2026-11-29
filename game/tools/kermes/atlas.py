"""
Arma el atlas de texturas de la kermés con las láminas pintadas de tex/:

  python3 atlas.py ../../src/assets/kermes-atlas.jpg

Son 16 casilleros de 256 px en una imagen de 1024. El orden es el de TILES en modelos.py.
"""
import sys
from PIL import Image, ImageEnhance, ImageOps

T = 256
def tex(name):
    return Image.open(f'{__file__.rsplit("/", 1)[0]}/tex/{name}.jpg').convert('RGB').resize((T, T), Image.LANCZOS)

def tint(im, color, keep=0.0):
    g = ImageOps.grayscale(im)
    out = ImageOps.colorize(g, (0, 0, 0), color, mid=tuple(int(c * 0.62) for c in color))
    return Image.blend(out, im, keep)

hueso, cruda, lata, lona, tela = tex('madera_hueso'), tex('madera_cruda'), tex('lata'), tex('lona'), tex('tela')
# La lona roja sale de la ámbar: se gira el tono de las franjas de color y el hueso queda igual.
h, s, v = lona.convert('HSV').split()
roja = Image.merge('HSV', (h.point(lambda x: (x - 24) % 256), s, v)).convert('RGB')
liso = ImageEnhance.Contrast(ImageOps.autocontrast(ImageOps.grayscale(tela))).enhance(0.25).point(lambda x: min(255, x + 70)).convert('RGB')
tiles = [
    hueso, cruda, ImageEnhance.Brightness(cruda).enhance(0.45), ImageEnhance.Brightness(ImageOps.grayscale(hueso).convert('RGB')).enhance(1.02),
    tex('chapa'), lona, tex('afiche'), tex('piedra'),
    lata, tex('agua'), tex('tierra'), ImageEnhance.Brightness(ImageOps.autocontrast(ImageOps.grayscale(tela)).convert('RGB')).enhance(1.25),
    liso, roja, tint(lata, (255, 205, 80), 0.15), liso,
]
atlas = Image.new('RGB', (T * 4, T * 4))
for i, t in enumerate(tiles):
    atlas.paste(t, ((i % 4) * T, (i // 4) * T))
atlas.save(sys.argv[1], quality=86, optimize=True)
print('atlas', atlas.size)
