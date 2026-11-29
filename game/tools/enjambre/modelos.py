"""
Modela en Blender, por código, todo lo que se mueve en Enjambre y lo guarda en un solo archivo:

  blender --background --python modelos.py -- ../../src/assets/enjambre.glb

No hay texturas ni materiales: cada cara lleva su color en el vértice. El alfa del color dice si la cara brilla
(0) o recibe luz (1), y el magenta puro es el lugar donde el juego pone el color de cada jugador.

Los héroes salen en cinco piezas (cuerpo, brazos y piernas) con el origen en la articulación, para animarlos
girando cada una. Lo demás es una sola malla por modelo, con el origen en el piso, mirando hacia -Y de Blender.
"""
import math, random, sys
import bpy, bmesh
from mathutils import Matrix, Vector, Euler

OUT = sys.argv[sys.argv.index('--') + 1]
TEAM = 'ff00ff'
random.seed(7)


def lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def rgba(hexa, glow=False):
    r, g, b = (int(hexa[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return (lin(r), lin(g), lin(b), 0.0 if glow else 1.0)


class Malla:
    """Una malla que se arma sumando piezas simples, cada una con su color."""

    def __init__(self):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.float_color.new('_COL')

    def _pintar(self, geom, color, glow, mat):
        verts = [e for e in geom if isinstance(e, bmesh.types.BMVert)]
        bmesh.ops.transform(self.bm, matrix=mat, verts=verts)
        c = rgba(color, glow)
        caras = set()
        for v in verts:
            caras.update(v.link_faces)
        for f in caras:
            for l in f.loops:
                l[self.col] = c
        return verts

    @staticmethod
    def _mat(pos, size, rot):
        return Matrix.Translation(Vector(pos)) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4() @ Matrix.Diagonal((*size, 1))

    def caja(self, pos, size, color, rot=(0, 0, 0), glow=False, bisel=0.0):
        g = bmesh.ops.create_cube(self.bm, size=1)['verts']
        verts = self._pintar(g, color, glow, self._mat(pos, size, rot))
        if bisel > 0:
            aristas = set()
            for v in verts:
                aristas.update(v.link_edges)
            r = bmesh.ops.bevel(self.bm, geom=list(aristas), offset=bisel, segments=1, affect='EDGES')
            c = rgba(color, glow)
            for f in r['faces']:
                for l in f.loops:
                    l[self.col] = c

    def cilindro(self, pos, r, alto, color, rot=(0, 0, 0), lados=8, r2=None, glow=False):
        g = bmesh.ops.create_cone(self.bm, cap_ends=True, segments=lados, radius1=r, radius2=r if r2 is None else r2, depth=alto)['verts']
        self._pintar(g, color, glow, self._mat(pos, (1, 1, 1), rot))

    def esfera(self, pos, size, color, rot=(0, 0, 0), sub=1, glow=False, ruido=0.0):
        g = bmesh.ops.create_icosphere(self.bm, subdivisions=sub, radius=0.5)['verts']
        if ruido:
            for v in g:
                v.co *= 1 + random.uniform(-ruido, ruido)
        self._pintar(g, color, glow, self._mat(pos, size, rot))

    def aro(self, pos, r, grosor, color, rot=(0, 0, 0), lados=10, glow=False):
        """Un aro de sección cuadrada, acostado en el plano XY."""
        m = self._mat(pos, (1, 1, 1), rot)
        for i in range(lados):
            a0, a1 = 2 * math.pi * i / lados, 2 * math.pi * (i + 1) / lados
            am = (a0 + a1) / 2
            largo = 2 * r * math.sin(math.pi / lados) + grosor * 0.5
            g = bmesh.ops.create_cube(self.bm, size=1)['verts']
            local = Matrix.Translation((math.cos(am) * r, math.sin(am) * r, 0)) @ Matrix.Rotation(am + math.pi / 2, 4, 'Z') @ Matrix.Diagonal((largo, grosor, grosor, 1))
            self._pintar(g, color, glow, m @ local)

    def objeto(self, nombre, origen=(0, 0, 0)):
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces[:])
        bmesh.ops.translate(self.bm, verts=self.bm.verts[:], vec=-Vector(origen))
        me = bpy.data.meshes.new(nombre)
        self.bm.to_mesh(me)
        self.bm.free()
        ob = bpy.data.objects.new(nombre, me)
        ob.location = origen
        bpy.context.scene.collection.objects.link(ob)
        return ob


# Los colores de la marca y los del datacenter.
CARBON, CARBON2, GRIS, ACERO = '17171a', '26262b', '4a4a52', '8d8d96'
HUESO, CINTA, CIAN, ROJO, VERDE, MAGENTA = 'f1ede6', 'e4a32b', '38e8ff', 'ff4438', '3ecf8e', 'ff3df0'
PIEL = 'e8b48a'


# ---------- Héroes ----------

def heroe(nombre, traje, traje2, extra):
    cuerpo = Malla()
    # Torso, cintura y cuello.
    cuerpo.caja((0, 0, 0.74), (0.72, 0.44, 0.56), traje, bisel=0.05)
    cuerpo.caja((0, 0, 0.5), (0.6, 0.38, 0.14), CARBON2)
    cuerpo.caja((0, -0.2, 0.5), (0.16, 0.06, 0.1), CINTA)
    # La franja del color del jugador cruza el pecho y la espalda.
    cuerpo.caja((0, 0, 0.86), (0.74, 0.46, 0.1), TEAM)
    # Cabeza grande: se tiene que leer desde arriba.
    cuerpo.caja((0, 0, 1.32), (0.6, 0.56, 0.54), PIEL, bisel=0.06)
    extra(cuerpo)
    cuerpo.objeto(f'hero_{nombre}_body')
    for lado, x in (('L', 0.46), ('R', -0.46)):
        brazo = Malla()
        brazo.caja((x, 0, 0.78), (0.2, 0.24, 0.42), traje, bisel=0.03)
        brazo.caja((x, 0, 0.52), (0.2, 0.22, 0.14), PIEL, bisel=0.03)
        brazo.caja((x, 0, 0.98), (0.26, 0.3, 0.12), traje2, bisel=0.03)
        brazo.objeto(f'hero_{nombre}_arm{lado}', (x, 0, 0.98))
    for lado, x in (('L', 0.18), ('R', -0.18)):
        pierna = Malla()
        pierna.caja((x, 0, 0.27), (0.26, 0.28, 0.36), traje2, bisel=0.03)
        pierna.caja((x, -0.04, 0.06), (0.28, 0.38, 0.12), CARBON, bisel=0.02)
        pierna.objeto(f'hero_{nombre}_leg{lado}', (x, 0, 0.45))


def dev(m):
    # Buzo con capucha baja, auriculares y la notebook en la espalda.
    m.caja((0, 0.06, 1.36), (0.66, 0.5, 0.52), '2b3a55', bisel=0.06)
    m.caja((0, -0.285, 1.34), (0.46, 0.02, 0.14), CIAN, glow=True)
    m.caja((0, -0.27, 1.34), (0.52, 0.03, 0.2), CARBON)
    for x in (0.34, -0.34):
        m.cilindro((x, 0, 1.36), 0.13, 0.08, CARBON, rot=(0, 90, 0))
        m.cilindro((x * 1.1, 0, 1.36), 0.07, 0.04, TEAM, rot=(0, 90, 0))
    m.caja((0, 0, 1.63), (0.7, 0.08, 0.05), CARBON)
    m.caja((0, 0.27, 0.8), (0.52, 0.07, 0.38), ACERO, bisel=0.02)
    m.caja((0, 0.31, 0.8), (0.14, 0.02, 0.14), HUESO, glow=True)


def ops(m):
    # Casco, hombreras, antena y cinturón de herramientas.
    m.caja((0, 0, 1.5), (0.68, 0.64, 0.26), CINTA, bisel=0.06)
    m.caja((0, -0.3, 1.42), (0.7, 0.14, 0.06), CINTA)
    m.caja((0, -0.285, 1.26), (0.44, 0.02, 0.12), CARBON)
    m.caja((0.12, -0.3, 1.26), (0.1, 0.02, 0.06), HUESO, glow=True)
    m.caja((-0.12, -0.3, 1.26), (0.1, 0.02, 0.06), HUESO, glow=True)
    m.cilindro((0.24, 0.2, 1.8), 0.015, 0.4, ACERO, lados=4)
    m.esfera((0.24, 0.2, 2.02), (0.08, 0.08, 0.08), ROJO, sub=1, glow=True)
    m.caja((0, 0.26, 0.76), (0.5, 0.14, 0.46), GRIS, bisel=0.03)
    m.cilindro((0.14, 0.34, 0.78), 0.07, 0.4, ACERO, lados=6)
    m.cilindro((-0.14, 0.34, 0.78), 0.07, 0.4, ACERO, lados=6)
    for x in (0.3, -0.3, 0):
        m.caja((x, -0.22, 0.46), (0.12, 0.08, 0.16), GRIS)


def data(m):
    # Pelo corto, antiparras, guardapolvo largo y un aro de datos flotando arriba.
    m.caja((0, 0.03, 1.56), (0.64, 0.58, 0.16), '3a2a52', bisel=0.04)
    m.caja((0, 0.26, 1.34), (0.62, 0.1, 0.44), '3a2a52')
    for x in (0.15, -0.15):
        m.cilindro((x, -0.29, 1.34), 0.11, 0.04, CARBON, rot=(90, 0, 0))
        m.cilindro((x, -0.31, 1.34), 0.075, 0.03, VERDE, rot=(90, 0, 0), glow=True)
    m.caja((0, 0.02, 0.4), (0.78, 0.5, 0.36), HUESO, bisel=0.04)
    m.aro((0, 0, 1.92), 0.34, 0.05, VERDE, glow=True, rot=(12, 0, 0))
    m.caja((0, 0.26, 0.86), (0.3, 0.06, 0.3), VERDE, glow=True)


def sec(m):
    # Capucha en punta, máscara con una sola ranura, bufanda y dos hojas cruzadas.
    m.caja((0, 0.04, 1.36), (0.68, 0.6, 0.6), '1f2a22', bisel=0.08)
    m.cilindro((0, 0.1, 1.76), 0.26, 0.3, '1f2a22', lados=4, r2=0.02, rot=(-14, 0, 45))
    m.caja((0, -0.27, 1.3), (0.5, 0.04, 0.34), CARBON)
    m.caja((0, -0.295, 1.34), (0.38, 0.02, 0.06), ROJO, glow=True)
    m.caja((0, -0.06, 1.06), (0.76, 0.56, 0.12), TEAM)
    m.caja((0.2, 0.3, 0.9), (0.14, 0.1, 0.5), TEAM, rot=(0, 20, 0))
    for a in (38, -38):
        m.caja((0, 0.3, 0.86), (0.07, 0.04, 0.95), ACERO, rot=(0, a, 0))
        m.caja((0, 0.33, 0.86), (0.03, 0.02, 0.9), CIAN, rot=(0, a, 0), glow=True)


# ---------- Bichos ----------

def patas(m, n, ancho, largo, alto, color, y0, y1, grosor=0.06):
    for i in range(n):
        y = y0 + (y1 - y0) * (i / max(1, n - 1))
        for s in (1, -1):
            giro = (i - (n - 1) / 2) * 14
            m.caja((s * (ancho + largo * 0.3), y, alto), (largo * 0.7, grosor, grosor), color, rot=(0, s * 28, s * giro))
            m.caja((s * (ancho + largo * 0.78), y - math.sin(math.radians(giro)) * 0.1, alto * 0.48), (grosor, grosor, alto), color, rot=(0, s * -14, 0))


def bug():
    m = Malla()
    m.esfera((0, 0.06, 0.34), (0.86, 1.02, 0.52), '2a2d3a', sub=2)
    m.caja((0, 0.08, 0.6), (0.03, 0.8, 0.03), CIAN, glow=True)
    m.caja((0.2, 0.2, 0.55), (0.12, 0.3, 0.03), CINTA, rot=(0, 18, 0))
    m.caja((-0.2, 0.2, 0.55), (0.12, 0.3, 0.03), CINTA, rot=(0, -18, 0))
    m.caja((0, -0.44, 0.3), (0.5, 0.3, 0.3), CARBON, bisel=0.05)
    for s in (1, -1):
        m.caja((s * 0.15, -0.6, 0.36), (0.12, 0.04, 0.1), ROJO, glow=True)
        m.caja((s * 0.16, -0.68, 0.2), (0.06, 0.24, 0.06), ACERO, rot=(0, 0, s * -22))
        m.caja((s * 0.2, -0.56, 0.62), (0.03, 0.03, 0.3), GRIS, rot=(-30, s * 25, 0))
    patas(m, 3, 0.36, 0.42, 0.26, CARBON, -0.25, 0.36)
    return m.objeto('bug')


def acaro():
    m = Malla()
    m.cilindro((0, 0, 0.3), 0.3, 0.2, '3b2f4a', lados=6, r2=0.12)
    m.cilindro((0, 0, 0.16), 0.3, 0.1, '241c30', lados=6)
    m.esfera((0, -0.22, 0.28), (0.2, 0.2, 0.2), CIAN, sub=1, glow=True)
    for a in range(3):
        m.cilindro((math.cos(a * 2.1 + 1) * 0.14, 0.05 + math.sin(a * 2.1 + 1) * 0.14, 0.46), 0.05, 0.22, MAGENTA, lados=4, r2=0.0)
    patas(m, 2, 0.24, 0.3, 0.18, '241c30', -0.14, 0.18, 0.05)
    return m.objeto('acaro')


def glitch():
    # Un cubo que no terminó de cargar: tajadas corridas y caras de colores equivocados.
    m = Malla()
    m.caja((0.06, 0, 0.42), (0.7, 0.7, 0.2), CARBON2)
    m.caja((-0.1, 0.04, 0.64), (0.7, 0.7, 0.2), '30303a')
    m.caja((0.1, -0.05, 0.86), (0.7, 0.7, 0.2), CARBON2)
    m.caja((0.42, 0, 0.42), (0.03, 0.72, 0.2), MAGENTA, glow=True)
    m.caja((-0.46, 0.04, 0.64), (0.03, 0.72, 0.2), CIAN, glow=True)
    m.caja((0.46, -0.05, 0.86), (0.03, 0.72, 0.2), HUESO, glow=True)
    m.caja((-0.02, -0.33, 0.66), (0.36, 0.03, 0.1), MAGENTA, glow=True)
    m.caja((0.2, -0.41, 0.88), (0.14, 0.03, 0.1), CIAN, glow=True)
    for x, y, z, c in ((0.5, 0.3, 1.1, MAGENTA), (-0.5, -0.3, 0.3, CIAN), (0.3, -0.5, 1.2, HUESO), (-0.4, 0.4, 1.05, MAGENTA)):
        m.caja((x, y, z), (0.12, 0.12, 0.12), c, glow=True)
    return m.objeto('glitch')


def gusano():
    m = Malla()
    for i, (y, r) in enumerate(((-0.5, 0.95), (0.25, 0.84), (0.9, 0.68), (1.42, 0.5))):
        m.esfera((0, y, r * 0.5), (r * 1.25, r * 1.1, r), '5a3a2e' if i % 2 == 0 else '6d4636', sub=2)
        m.aro((0, y + 0.3, r * 0.48), r * 0.5, 0.07, CINTA, rot=(90, 0, 0), lados=8)
    m.cilindro((0, -0.98, 0.48), 0.4, 0.14, CARBON, rot=(90, 0, 0), lados=8)
    m.cilindro((0, -1.03, 0.48), 0.3, 0.06, ROJO, rot=(90, 0, 0), lados=8, glow=True)
    for a in range(6):
        ang = a / 6 * 2 * math.pi
        m.cilindro((math.cos(ang) * 0.3, -1.1, 0.48 + math.sin(ang) * 0.3), 0.07, 0.24, HUESO, rot=(90, 0, 0), lados=4, r2=0.0)
    for s in (1, -1):
        m.esfera((s * 0.42, -0.72, 0.9), (0.16, 0.16, 0.16), ROJO, sub=1, glow=True)
    return m.objeto('gusano')


def troyano():
    # Un caballo de madera con ruedas. Adentro trae lo que trae.
    m = Malla()
    madera, madera2 = 'a8713f', '7d5230'
    m.caja((0, 0.05, 0.62), (0.44, 0.9, 0.42), madera, bisel=0.05)
    m.caja((0, -0.42, 0.98), (0.3, 0.3, 0.6), madera, rot=(-24, 0, 0), bisel=0.04)
    m.caja((0, -0.66, 1.2), (0.28, 0.5, 0.26), madera2, rot=(18, 0, 0), bisel=0.04)
    m.caja((0, -0.3, 1.2), (0.08, 0.5, 0.36), CARBON, rot=(-24, 0, 0))
    for s in (1, -1):
        m.caja((s * 0.145, -0.62, 1.26), (0.02, 0.1, 0.08), ROJO, glow=True)
        m.caja((s * 0.1, -0.46, 1.44), (0.07, 0.06, 0.16), madera2)
        for y in (-0.3, 0.38):
            m.caja((s * 0.16, y, 0.32), (0.1, 0.12, 0.34), madera2)
            m.cilindro((s * 0.24, y, 0.15), 0.15, 0.06, CARBON, rot=(0, 90, 0), lados=8)
    m.caja((0, 0.05, 0.84), (0.2, 0.3, 0.02), ROJO, glow=True)
    m.caja((0, 0.52, 0.8), (0.06, 0.06, 0.4), CARBON, rot=(-40, 0, 0))
    return m.objeto('troyano')


def dorado():
    m = Malla()
    oro, oro2 = 'f4c430', 'b8860b'
    m.esfera((0, 0.06, 0.4), (0.9, 1.05, 0.6), oro, sub=2)
    m.caja((0, 0.08, 0.7), (0.03, 0.8, 0.03), HUESO, glow=True)
    m.caja((0, -0.46, 0.34), (0.5, 0.3, 0.32), oro2, bisel=0.05)
    for s in (1, -1):
        m.caja((s * 0.15, -0.62, 0.4), (0.12, 0.04, 0.1), HUESO, glow=True)
    for a in range(5):
        ang = a / 5 * 2 * math.pi
        m.cilindro((math.cos(ang) * 0.2, -0.4 + math.sin(ang) * 0.2, 0.68), 0.06, 0.24, HUESO, lados=4, r2=0.0, glow=True)
    m.aro((0, -0.4, 0.56), 0.2, 0.06, oro2, lados=8)
    patas(m, 3, 0.38, 0.42, 0.28, oro2, -0.25, 0.36)
    return m.objeto('dorado')


# ---------- Jefes ----------

def null_pointer():
    # Una bestia acorazada con un cursor por cuerno y un hueco donde debería haber algo.
    m = Malla()
    m.esfera((0, 0.3, 1.5), (3.4, 3.8, 2.6), '23232b', sub=2)
    for i, y in enumerate((-0.6, 0.3, 1.2)):
        m.caja((0, y, 2.75 - i * 0.12), (2.3 - i * 0.3, 0.5, 0.2), GRIS, bisel=0.06)
        m.caja((0, y, 2.88 - i * 0.12), (1.6 - i * 0.3, 0.14, 0.06), ROJO, glow=True)
    m.caja((0, -1.6, 1.3), (1.9, 1.3, 1.5), CARBON2, bisel=0.16)
    # El cursor: una flecha blanca que apunta adelante.
    m.cilindro((0, -3.0, 1.5), 0.62, 1.3, HUESO, rot=(90, 0, 0), lados=3, r2=0.0)
    m.caja((0, -2.2, 1.5), (0.34, 0.8, 0.3), HUESO)
    m.aro((0, -2.27, 0.95), 0.34, 0.1, ROJO, rot=(90, 0, 0), lados=10, glow=True)
    m.caja((0, -2.27, 0.95), (0.06, 0.06, 0.9), ROJO, rot=(0, 45, 0), glow=True)
    for s in (1, -1):
        m.caja((s * 0.62, -2.27, 1.72), (0.36, 0.06, 0.16), ROJO, rot=(0, s * 18, 0), glow=True)
        m.cilindro((s * 1.15, -1.6, 2.3), 0.22, 1.0, HUESO, rot=(50, s * 30, 0), lados=5, r2=0.0)
    patas(m, 3, 1.4, 1.5, 1.0, CARBON, -1.0, 1.5, 0.24)
    return m.objeto('null')


def leak():
    # Una masa que pierde memoria por todos lados.
    m = Malla()
    m.esfera((0, 0, 1.5), (4.4, 4.4, 3.2), '1f8f5f', sub=3, ruido=0.07)
    m.esfera((0, 0, 1.2), (3.0, 3.0, 2.0), VERDE, sub=2, glow=True)
    for i in range(9):
        a = i * 2.4
        r = 1.5 + (i % 3) * 0.3
        m.esfera((math.cos(a) * r, math.sin(a) * r, 0.45 + (i % 4) * 0.5), (0.9, 0.9, 0.9), '27a56e', sub=1, ruido=0.1)
    for i in range(7):
        a = -1.57 + (i - 3) * 0.36
        z = 1.5 + (i % 3) * 0.5
        m.esfera((math.cos(a) * 2.02, math.sin(a) * 2.02, z), (0.5, 0.5, 0.5), HUESO, sub=1, glow=True)
        m.esfera((math.cos(a) * 2.2, math.sin(a) * 2.2, z), (0.24, 0.24, 0.24), CARBON, sub=1)
    for i in range(6):
        a = i * 1.05 + 0.4
        m.cilindro((math.cos(a) * 2.4, math.sin(a) * 2.4, 0.08), 0.5, 0.16, '1f8f5f', lados=7)
    return m.objeto('leak')


def nodo():
    # Una torre de la botnet: un servidor zombi con su antena.
    m = Malla()
    m.cilindro((0, 0, 0.2), 1.25, 0.4, CARBON2, lados=6)
    m.cilindro((0, 0, 1.5), 0.85, 2.3, '2a2a33', lados=6)
    for z in (0.75, 1.3, 1.85, 2.4):
        m.cilindro((0, 0, z), 0.9, 0.08, MAGENTA, lados=6, glow=True)
    m.cilindro((0, 0, 2.8), 1.05, 0.3, GRIS, lados=6)
    m.cilindro((0, 0, 3.5), 0.05, 1.2, ACERO, lados=4)
    m.esfera((0, 0, 4.15), (0.36, 0.36, 0.36), MAGENTA, sub=1, glow=True)
    m.cilindro((0.5, 0, 3.2), 0.5, 0.2, ACERO, lados=8, r2=0.1, rot=(0, 50, 0))
    for a in range(6):
        ang = a / 6 * 2 * math.pi + 0.52
        m.caja((math.cos(ang) * 0.76, math.sin(ang) * 0.76, 1.55), (0.06, 0.5, 0.2), ROJO, rot=(0, 0, math.degrees(ang)), glow=True)
    return m.objeto('nodo')


def kernel():
    # El jefe final: un núcleo enjaulado, con una pantalla azul por cara.
    m = Malla()
    m.esfera((0, 0, 2.5), (3.0, 3.0, 3.0), ROJO, sub=2, glow=True)
    m.aro((0, 0, 2.5), 2.1, 0.3, CARBON2, lados=12)
    m.aro((0, 0, 2.5), 2.1, 0.3, CARBON2, rot=(90, 0, 0), lados=12)
    m.aro((0, 0, 2.5), 2.1, 0.3, GRIS, rot=(90, 0, 90), lados=12)
    m.caja((0, -2.2, 2.6), (1.9, 0.2, 1.3), '1747d1', glow=True)
    m.caja((0, -2.16, 2.6), (2.1, 0.2, 1.5), CARBON)
    m.caja((-0.45, -2.32, 2.85), (0.16, 0.04, 0.16), HUESO, glow=True)
    m.caja((-0.45, -2.32, 2.5), (0.16, 0.04, 0.16), HUESO, glow=True)
    m.caja((0.2, -2.32, 2.68), (0.5, 0.04, 0.12), HUESO, rot=(0, 90, 0), glow=True)
    for i in range(3):
        m.caja((-0.1, -2.32, 2.2 - i * 0.12), (1.3 - i * 0.3, 0.04, 0.05), HUESO, glow=True)
    for i in range(8):
        a = i / 8 * 2 * math.pi + 0.39
        c, s = math.cos(a), math.sin(a)
        deg = math.degrees(a)
        m.caja((c * 2.9, s * 2.9, 2.9), (1.9, 0.34, 0.34), CARBON2, rot=(0, -32, deg), bisel=0.05)
        m.caja((c * 4.1, s * 4.1, 1.6), (0.3, 0.3, 3.2), GRIS, rot=(0, 16, deg), bisel=0.05)
        m.cilindro((c * 4.5, s * 4.5, 0.2), 0.24, 0.5, ROJO, lados=4, r2=0.0, rot=(180, 0, 0), glow=True)
        m.cilindro((c * 1.3, s * 1.3, 4.3), 0.22, 1.1, HUESO, lados=4, r2=0.0, rot=(0, 24, deg))
    return m.objeto('kernel')


# ---------- Lo que hay tirado por el mapa ----------

def cofre():
    m = Malla()
    m.caja((0, 0, 0.36), (1.3, 0.9, 0.7), CARBON2, bisel=0.06)
    m.caja((0, 0, 0.84), (1.36, 0.96, 0.3), GRIS, bisel=0.1)
    m.caja((0, 0, 0.7), (1.38, 0.98, 0.06), CINTA, glow=True)
    m.caja((0, -0.48, 0.62), (0.26, 0.08, 0.3), CINTA, bisel=0.03)
    for x in (0.5, -0.5):
        m.caja((x, 0, 0.6), (0.1, 0.99, 1.0), ACERO)
    return m.objeto('cofre')


def terminal():
    m = Malla()
    m.caja((0, 0, 0.5), (1.5, 0.8, 1.0), CARBON2, bisel=0.06)
    m.caja((0, -0.12, 1.4), (1.3, 0.14, 0.9), GRIS, rot=(-14, 0, 0), bisel=0.04)
    m.caja((0, -0.2, 1.42), (1.14, 0.04, 0.74), '0c2f1c', rot=(-14, 0, 0))
    for i, w in enumerate((0.8, 0.5, 0.66, 0.3)):
        m.caja((-0.5 + w / 2, -0.24, 1.66 - i * 0.14), (w, 0.03, 0.06), VERDE, rot=(-14, 0, 0), glow=True)
    m.caja((0, -0.3, 1.02), (1.1, 0.34, 0.05), ACERO, rot=(12, 0, 0))
    m.caja((0.5, -0.3, 1.06), (0.12, 0.12, 0.04), ROJO, rot=(12, 0, 0), glow=True)
    return m.objeto('terminal')


def pato():
    m = Malla()
    am = 'f4c430'
    m.esfera((0, 0.08, 0.36), (0.8, 1.0, 0.66), am, sub=2)
    m.esfera((0, -0.3, 0.82), (0.56, 0.56, 0.56), am, sub=2)
    m.caja((0, -0.6, 0.78), (0.3, 0.26, 0.1), 'ff7a1a', bisel=0.03)
    m.cilindro((0, 0.56, 0.5), 0.2, 0.3, am, lados=4, r2=0.0, rot=(-60, 0, 0))
    for s in (1, -1):
        m.esfera((s * 0.2, -0.46, 0.92), (0.1, 0.1, 0.1), CARBON, sub=1)
        m.caja((s * 0.4, 0.12, 0.4), (0.08, 0.5, 0.3), 'e0b020', rot=(0, 0, s * 8))
    return m.objeto('pato')


def cafe():
    m = Malla()
    m.caja((0, 0.1, 0.8), (1.0, 0.7, 1.6), '3a2a22', bisel=0.06)
    m.caja((0, -0.2, 0.2), (1.0, 0.5, 0.2), GRIS)
    m.caja((0, -0.26, 1.34), (0.8, 0.04, 0.3), CINTA, glow=True)
    m.cilindro((0, -0.26, 1.0), 0.06, 0.2, ACERO, lados=6)
    m.cilindro((0, -0.26, 0.46), 0.17, 0.3, HUESO, lados=8, r2=0.2)
    m.cilindro((0, -0.26, 0.62), 0.16, 0.02, '4a2c17', lados=8)
    for i in range(3):
        m.caja((-0.25 + i * 0.25, -0.26, 1.1), (0.1, 0.04, 0.1), HUESO if i else ROJO, glow=True)
    return m.objeto('cafe')


SEGMENTOS = {'4': 'bcfg', '0': 'abcdef'}


def e404():
    # Un cartel de siete segmentos que dice lo que dice.
    m = Malla()
    m.cilindro((0, 0, 0.7), 0.08, 1.4, ACERO, lados=6)
    m.cilindro((0, 0, 0.06), 0.4, 0.12, GRIS, lados=8)
    m.caja((0, 0, 1.9), (2.5, 0.16, 1.3), CARBON, bisel=0.05)
    for i, d in enumerate('404'):
        cx = -0.78 + i * 0.78
        seg = {'a': (0, 0.42, 0.4, 0.08), 'g': (0, 0, 0.4, 0.08), 'd': (0, -0.42, 0.4, 0.08), 'f': (-0.24, 0.21, 0.08, 0.36),
               'b': (0.24, 0.21, 0.08, 0.36), 'e': (-0.24, -0.21, 0.08, 0.36), 'c': (0.24, -0.21, 0.08, 0.36)}
        for s in SEGMENTOS[d]:
            x, z, w, h = seg[s]
            m.caja((cx + x, -0.1, 1.9 + z), (w, 0.04, h), ROJO, glow=True)
    return m.objeto('e404')


def daemon():
    # Un proceso que quedó corriendo de fondo: un nido que escupe ácaros.
    m = Malla()
    m.cilindro((0, 0, 0.14), 0.62, 0.28, '241c30', lados=8)
    m.esfera((0, 0, 0.62), (1.05, 1.05, 0.95), '3b2f4a', sub=2, ruido=0.05)
    m.esfera((0, 0, 0.7), (0.7, 0.7, 0.7), MAGENTA, sub=2, glow=True)
    for a in range(6):
        ang = a / 6 * 2 * math.pi
        m.cilindro((math.cos(ang) * 0.42, math.sin(ang) * 0.42, 0.98), 0.13, 0.3, '241c30', lados=6, r2=0.07, rot=(math.degrees(math.sin(ang)) * -0.5, math.degrees(math.cos(ang)) * 0.5, 0))
        m.cilindro((math.cos(ang) * 0.47, math.sin(ang) * 0.47, 1.14), 0.07, 0.03, CIAN, lados=6, glow=True)
    m.aro((0, 0, 0.3), 0.6, 0.06, CINTA, lados=10)
    return m.objeto('daemon')


def overflow():
    # Un ariete: cabeza de cuña y lomo de pila que se desborda.
    m = Malla()
    m.caja((0, 0.1, 0.42), (0.62, 1.0, 0.44), '3a2326', bisel=0.06)
    m.cilindro((0, -0.62, 0.42), 0.4, 0.6, ACERO, rot=(90, 0, 0), lados=4, r2=0.04)
    for i in range(4):
        m.caja((0, -0.2 + i * 0.26, 0.7 + i * 0.07), (0.5 - i * 0.05, 0.2, 0.08), ROJO if i % 2 == 0 else CINTA, glow=(i % 2 == 0))
    for s in (1, -1):
        m.caja((s * 0.2, -0.42, 0.6), (0.1, 0.04, 0.08), HUESO, glow=True)
        m.cilindro((s * 0.36, 0.34, 0.2), 0.2, 0.1, CARBON, rot=(0, 90, 0), lados=8)
        m.cilindro((s * 0.36, -0.2, 0.2), 0.2, 0.1, CARBON, rot=(0, 90, 0), lados=8)
    return m.objeto('overflow')


def loop():
    # Infinite Loop: dos aros cruzados que nunca terminan de girar alrededor de un ojo.
    m = Malla()
    m.esfera((0, 0, 2.0), (2.2, 2.2, 2.2), '1b2440', sub=2)
    m.esfera((0, -0.75, 2.0), (1.3, 1.0, 1.3), CIAN, sub=2, glow=True)
    m.esfera((0, -1.18, 2.0), (0.55, 0.3, 0.55), CARBON, sub=1)
    m.aro((0, 0, 2.0), 2.3, 0.34, GRIS, rot=(28, 0, 0), lados=14)
    m.aro((0, 0, 2.0), 2.3, 0.34, CARBON2, rot=(-28, 0, 60), lados=14)
    m.aro((0, 0, 2.0), 2.9, 0.16, CIAN, rot=(0, 0, 0), lados=16, glow=True)
    for i in range(8):
        a = i / 8 * 2 * math.pi
        m.cilindro((math.cos(a) * 2.9, math.sin(a) * 2.9, 2.0), 0.3, 0.9, HUESO, lados=4, r2=0.0, rot=(0, 90, math.degrees(a)))
    m.cilindro((0, 0, 0.4), 0.9, 0.8, CARBON2, lados=8, r2=0.4)
    return m.objeto('loop')


def gc():
    # Garbage Collector: una aspiradora industrial con boca de trituradora.
    m = Malla()
    m.caja((0, 0.4, 1.5), (3.6, 3.4, 2.4), '4a4d3a', bisel=0.3)
    m.caja((0, 0.4, 2.8), (2.6, 2.4, 0.4), GRIS, bisel=0.1)
    m.cilindro((0, -1.7, 1.3), 1.5, 1.2, CARBON, rot=(90, 0, 0), lados=10, r2=1.9)
    m.cilindro((0, -2.2, 1.3), 1.5, 0.3, VERDE, rot=(90, 0, 0), lados=10, glow=True)
    for a in range(8):
        ang = a / 8 * 2 * math.pi
        m.cilindro((math.cos(ang) * 1.2, -2.5, 1.3 + math.sin(ang) * 1.2), 0.2, 0.7, HUESO, rot=(90, 0, 0), lados=4, r2=0.0)
    for s in (1, -1):
        m.caja((s * 1.0, -1.2, 2.75), (0.6, 0.1, 0.3), CINTA, rot=(0, s * 14, 0), glow=True)
        m.cilindro((s * 1.9, 0.4, 0.5), 0.5, 0.5, CARBON, rot=(0, 90, 0), lados=10)
        m.cilindro((s * 1.9, 1.5, 0.5), 0.5, 0.5, CARBON, rot=(0, 90, 0), lados=10)
        m.cilindro((s * 1.2, 1.7, 3.3), 0.3, 1.2, ACERO, lados=6)
        m.cilindro((s * 1.2, 1.7, 3.95), 0.36, 0.14, VERDE, lados=6, glow=True)
    for i in range(3):
        m.caja((0, 0.2 + i * 0.6, 3.02), (1.8, 0.14, 0.06), CINTA, glow=True)
    return m.objeto('gc')


def ransom():
    # Ransomware: un candado enorme con una calavera de píxeles en el frente.
    m = Malla()
    m.caja((0, 0, 1.5), (3.2, 1.8, 2.6), '3a1620', bisel=0.24)
    m.aro((0, 0, 3.1), 1.0, 0.44, ACERO, rot=(90, 0, 0), lados=12)
    m.caja((0, -0.95, 1.7), (1.6, 0.1, 1.2), HUESO, glow=True)
    for s in (1, -1):
        m.caja((s * 0.4, -1.02, 1.9), (0.4, 0.06, 0.4), CARBON)
        m.caja((s * 1.3, -0.96, 0.6), (0.3, 0.1, 0.3), ROJO, glow=True)
        m.caja((s * 1.3, -0.96, 2.5), (0.3, 0.1, 0.3), ROJO, glow=True)
    m.caja((0, -1.02, 1.5), (0.16, 0.06, 0.24), CARBON)
    for i in range(4):
        m.caja((-0.45 + i * 0.3, -1.02, 1.2), (0.14, 0.06, 0.24), CARBON)
    m.cilindro((0, 0, 0.2), 2.1, 0.4, CARBON2, lados=8)
    for a in range(4):
        ang = a / 4 * 2 * math.pi + 0.78
        m.cilindro((math.cos(ang) * 1.9, math.sin(ang) * 1.9, 3.0), 0.2, 1.0, ROJO, lados=4, r2=0.0, glow=True)
    return m.objeto('ransom')


def gema():
    # El cristal de experiencia: dos pirámides pegadas, con una faja.
    m = Malla()
    m.cilindro((0, 0, 0.27), 0.3, 0.46, HUESO, lados=6, r2=0.0)
    m.cilindro((0, 0, -0.14), 0.3, 0.36, 'c9c4ba', lados=6, r2=0.0, rot=(180, 0, 0))
    m.cilindro((0, 0, 0.04), 0.315, 0.05, HUESO, lados=6, glow=True)
    return m.objeto('gema')


def dron():
    m = Malla()
    m.caja((0, 0, 0), (0.4, 0.5, 0.16), HUESO, bisel=0.04)
    m.caja((0, -0.26, 0), (0.2, 0.04, 0.08), CIAN, glow=True)
    for x in (0.34, -0.34):
        for y in (0.3, -0.3):
            m.caja((x * 0.6, y * 0.6, 0.02), (0.3, 0.06, 0.04), GRIS, rot=(0, 0, 45 if x * y > 0 else -45))
            m.cilindro((x, y, 0.08), 0.2, 0.02, CIAN, lados=8, glow=True)
    return m.objeto('dron')


bpy.ops.wm.read_factory_settings(use_empty=True)
heroe('dev', '2b3a55', '1f2a3d', dev)
heroe('ops', '50535c', '2e3036', ops)
heroe('data', 'f1ede6', '3a2a52', data)
heroe('sec', '26332a', '161d18', sec)
for hacer in (bug, acaro, glitch, gusano, troyano, dorado, daemon, overflow, null_pointer, leak, nodo, kernel, loop, gc, ransom, gema, cofre, terminal, pato, cafe, e404, dron):
    hacer()

tris = sum(len(o.data.polygons) for o in bpy.data.objects)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_vertex_color='NONE', export_attributes=True, export_materials='NONE', export_texcoords=False,
                          export_yup=True, export_apply=True)
print(f'enjambre: {len(bpy.data.objects)} piezas, {tris} triángulos')
for o in bpy.data.objects:
    print(f'  {o.name}: {len(o.data.polygons)}')
