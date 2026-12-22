"""
Arma el atlas de texturas de la kermés con las láminas pintadas de tex/:

  python3 atlas.py ../../src/assets/kermes-atlas.jpg

Son 16 casilleros de 512 px en una imagen de 2048. El orden es el de TILES en modelos.py.
"""
import sys
from PIL import Image, ImageChops, ImageEnhance, ImageOps

T = 512
def tex(name):
    return Image.open(f'{__file__.rsplit("/", 1)[0]}/tex/{name}.jpg').convert('RGB').resize((T, T), Image.LANCZOS)

def tint(im, color, keep=0.0):
    g = ImageOps.grayscale(im)
    out = ImageOps.colorize(g, (0, 0, 0), color, mid=tuple(int(c * 0.62) for c in color))
    return Image.blend(out, im, keep)

def pintada(im, medio, fuerza):
    """Acerca la lámina a un color parejo: queda la veta, se va la foto. A tres metros se lee el color, no la mancha."""
    return Image.blend(im, Image.new('RGB', im.size, medio), fuerza)

def franjas(a, b, n=8):
    """Lona a rayas de borde limpio, con la trama de la tela encima."""
    im = Image.new('RGB', (T, T))
    for k in range(n):
        im.paste(a if k % 2 == 0 else b, (k * T // n, 0, (k + 1) * T // n, T))
    trama = ImageOps.autocontrast(ImageOps.grayscale(tela)).point(lambda x: 214 + x * 41 // 255).convert('RGB')
    return ImageChops.multiply(im, trama)

hueso, cruda, lata, tela = tex('madera_hueso'), tex('madera_cruda'), tex('lata'), tex('tela')
hueso = pintada(hueso, (255, 243, 222), 0.45)
cruda = pintada(ImageEnhance.Brightness(cruda).enhance(1.35), (214, 146, 82), 0.42)
ROJO, CREMA, AZUL = (206, 40, 58), (255, 244, 224), (52, 116, 190)
roja, azul = franjas(ROJO, CREMA), franjas(AZUL, CREMA)
liso = ImageEnhance.Contrast(ImageOps.autocontrast(ImageOps.grayscale(tela))).enhance(0.25).point(lambda x: min(255, x + 70)).convert('RGB')
tiles = [
    hueso, cruda, ImageEnhance.Brightness(cruda).enhance(0.5), ImageEnhance.Brightness(ImageOps.grayscale(hueso).convert('RGB')).enhance(1.02),
    pintada(tex('chapa'), (150, 170, 196), 0.45), roja, pintada(tex('afiche'), (206, 40, 58), 0.35), pintada(ImageEnhance.Brightness(tex('piedra')).enhance(2.0), (150, 136, 170), 0.35),
    lata, tex('agua'), pintada(ImageEnhance.Brightness(tex('tierra')).enhance(1.9), (176, 150, 128), 0.45), ImageEnhance.Brightness(ImageOps.autocontrast(ImageOps.grayscale(tela)).convert('RGB')).enhance(1.25),
    liso, azul, tint(lata, (255, 205, 80), 0.15), liso,
]
atlas = Image.new('RGB', (T * 4, T * 4))
for i, t in enumerate(tiles):
    atlas.paste(t, ((i % 4) * T, (i // 4) * T))
atlas.save(sys.argv[1], quality=86, optimize=True)
print('atlas', atlas.size)
