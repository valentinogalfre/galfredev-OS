"""
Modela en Blender, por código, todo lo de Gran Premio y lo guarda en un solo archivo:

  blender -b -P modelos.py -- ../../src/assets/premio.bin

No lleva texturas ni luces: cada cara tiene un color plano y su normal, y el juego decide con eso si está al sol, a media
luz o a la sombra, como en un afiche impreso a tres tintas. El alfa del color dice de qué se trata: 0 se pinta del color
del jugador, 128 es una luz (no se oscurece) y 255 es color propio.

En Blender el frente es +Y, la derecha +X y arriba +Z. El archivo es propio porque pesa la mitad que un GLB y se lee en
cinco líneas: un JSON con los modelos y sus piezas que se mueven, y después los vértices y los índices (ver modelos.ts).
"""
import json, math, random, struct, sys
import bpy, bmesh
from mathutils import Euler, Matrix, Vector

OUT = sys.argv[sys.argv.index('--') + 1]
random.seed(7)
HUESO, CINTA, CARBON, BLANCO = 'f1ede6', 'e4a32b', '1b1a1f', 'ffffff'
ROJO, VIDRIO, CROMO, GOMA, MADERA, GRIS = 'c8372d', '24404f', 'd9d4c8', '221f24', '8a5a34', '8c8a88'
P, L = 0, 128  # Se pinta del color del jugador; es una luz.


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


class Pieza:
    """Un modelo que se arma sumando formas simples."""

    def __init__(self):
        self.caras = []  # (vértices, color, alfa, eje)
        self.ejes = [(0.0, 0.0, 0.0, 0)]
        self.eje = 0

    def articular(self, pos, tipo):
        """Lo que se agregue de acá en más gira alrededor de [pos]. Tipos: 1 rueda, 2 rueda que dobla, 3 carga que se sacude, 4 pata, 5 cabeza."""
        self.ejes.append((*pos, tipo))
        self.eje = len(self.ejes) - 1

    def fijo(self):
        self.eje = 0

    def _malla(self, bm, mat, tinte, alfa):
        bmesh.ops.transform(bm, matrix=mat, verts=bm.verts[:])
        if mat.determinant() < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
        bm.normal_update()
        for f in bm.faces:
            c = tinte(f) if callable(tinte) else tinte
            a = alfa
            if isinstance(c, tuple):
                c, a = c
            self.caras.append(([v.co.copy() for v in f.verts], rgb(c), a, self.eje))
        bm.free()

    @staticmethod
    def _mat(pos, rot=(0, 0, 0), size=(1, 1, 1)):
        return Matrix.Translation(Vector(pos)) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4() @ Matrix.Diagonal((*size, 1))

    def caja(self, pos, size, tinte, rot=(0, 0, 0), alfa=255, bisel=0.0, punta=1.0):
        """[punta] achica la cara de arriba."""
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            k = punta if v.co.z > 0 else 1
            v.co = Vector((v.co.x * size[0] * k, v.co.y * size[1] * k, v.co.z * size[2]))
        if bisel:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bisel, segments=1, affect='EDGES')
        self._malla(bm, self._mat(pos, rot), tinte, alfa)

    def cil(self, pos, r, alto, tinte, rot=(0, 0, 0), lados=8, r2=None, alfa=255, tapas=True):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=tapas, segments=lados, radius1=r, radius2=r if r2 is None else r2, depth=alto)
        self._malla(bm, self._mat(pos, rot), tinte, alfa)

    def bola(self, pos, size, tinte, rot=(0, 0, 0), sub=1, alfa=255, ruido=0.0):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=0.5)
        if ruido:
            for v in bm.verts:
                v.co *= 1 + random.uniform(-ruido, ruido)
        self._malla(bm, self._mat(pos, rot, size if isinstance(size, tuple) else (size,) * 3), tinte, alfa)

    def plano(self, puntos, tinte, alfa=255):
        """Un polígono plano, con los puntos en sentido contrario al reloj mirado de frente."""
        self.caras.append(([Vector(p) for p in puntos], rgb(tinte), alfa, self.eje))

    def tubo(self, aros, tinte, alfa=255, tapas=True):
        """Una piel tendida entre [aros], que son listas de puntos con la misma cantidad y el mismo giro."""
        bm = bmesh.new()
        vs = [[bm.verts.new(p) for p in a] for a in aros]
        n = len(aros[0])
        for a, b in zip(vs, vs[1:]):
            for k in range(n):
                j = (k + 1) % n
                pts = []
                for v in (a[k], a[j], b[j], b[k]):
                    if all((v.co - o.co).length > 1e-5 for o in pts):
                        pts.append(v)
                if len(pts) > 2:
                    bm.faces.new(pts)
        if tapas:
            bm.faces.new(vs[0][::-1])
            bm.faces.new(vs[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        self._malla(bm, Matrix.Identity(4), tinte, alfa)

    def carroceria(self, cortes, tinte, alfa=255):
        """Cortes de adelante hacia atrás: (y, medio ancho abajo, medio ancho a la cintura, medio ancho arriba, z abajo, z cintura, z arriba)."""
        self.tubo([[(-a, y, z0), (-m, y, zm), (-t, y, z1), (t, y, z1), (m, y, zm), (a, y, z0)] for y, a, m, t, z0, zm, z1 in cortes], tinte, alfa)

    def firulete(self, x, y, z, alto, sentido, tinte, vueltas=1.35, grueso=0.09, espejo=1):
        """Una voluta de fileteado, pegada al costado de la chapa en [x]."""
        n, pts = 11, []
        for i in range(n + 1):
            t = i / n
            r = alto * (1 - t) ** 0.8 * 0.5 + 0.02
            a = t * vueltas * math.tau
            g = grueso * math.sin(math.pi * min(1, t * 0.9 + 0.1)) + 0.012
            cy, cz = y + sentido * math.cos(a) * r, z + espejo * math.sin(a) * r
            dy, dz = sentido * math.cos(a), espejo * math.sin(a)
            pts.append(((cy - dy * g / 2, cz - dz * g / 2), (cy + dy * g / 2, cz + dz * g / 2)))
        for (a, b), (c, d) in zip(pts, pts[1:]):
            q = [(x, *a), (x, *b), (x, *d), (x, *c)]
            nor = (Vector(q[1]) - Vector(q[0])).cross(Vector(q[2]) - Vector(q[0]))
            self.plano(q if nor.x * x > 0 else q[::-1], tinte)


MODELOS = {}


def modelo(nombre):
    def deco(f):
        p = Pieza()
        f(p)
        MODELOS[nombre] = p
        return f
    return deco


def rueda(p, x, y, r, ancho, dobla=False, llanta=CROMO, centro=CINTA, lados=10):
    p.articular((x, y, r), 2 if dobla else 1)
    p.cil((x, y, r), r, ancho, GOMA, rot=(0, 90, 0), lados=lados)
    s = 1 if x >= 0 else -1
    p.cil((x + s * ancho * 0.5, y, r), r * 0.62, 0.03, llanta, rot=(0, 90, 0), lados=lados)
    # Dos rayos de otro color: es lo que hace que se vea girar.
    p.caja((x + s * (ancho * 0.5 + 0.02), y, r), (0.02, r * 1.1, r * 0.2), centro)
    p.caja((x + s * (ancho * 0.5 + 0.02), y, r), (0.02, r * 0.2, r * 1.1), centro)
    p.fijo()


def ventanas(p, x, tramos, tinte=VIDRIO):
    """Vidrios de los dos costados: cada tramo es (y0, y1, z0, z1, corrimiento de arriba, x de arriba)."""
    for y0, y1, z0, z1, corre, xa in tramos:
        q = [(x, y0, z0), (x, y1, z0), (xa, y1 + corre[1], z1), (xa, y0 + corre[0], z1)]
        p.plano(q, tinte)
        p.plano([(-a, b, c) for a, b, c in q][::-1], tinte)


# ───────────────────────── Los que corren ─────────────────────────

@modelo('remis')
def _(p):
    # Un sedán cuadrado, de los que esperan en la puerta de la agencia.
    p.carroceria([(2.2, 0.82, 0.86, 0.8, 0.42, 0.62, 0.8), (2.05, 0.9, 0.96, 0.86, 0.32, 0.66, 0.96), (0.95, 0.92, 1.0, 0.88, 0.3, 0.7, 1.04), (-1.15, 0.92, 1.0, 0.88, 0.3, 0.7, 1.06), (-2.1, 0.9, 0.95, 0.85, 0.34, 0.68, 1.02), (-2.24, 0.82, 0.86, 0.8, 0.44, 0.64, 0.86)], BLANCO, P)
    # Techo y parantes; los vidrios van apenas por afuera.
    p.carroceria([(1.0, 0.8, 0.8, 0.72, 1.0, 1.02, 1.04), (0.42, 0.84, 0.78, 0.7, 1.0, 1.3, 1.6), (-0.95, 0.84, 0.78, 0.7, 1.0, 1.3, 1.62), (-1.6, 0.8, 0.8, 0.72, 1.0, 1.02, 1.06)], BLANCO, P)
    p.plano([(-0.7, 0.98, 1.07), (0.7, 0.98, 1.07), (0.62, 0.47, 1.57), (-0.62, 0.47, 1.57)][::-1], VIDRIO)
    p.plano([(-0.68, -1.58, 1.1), (0.68, -1.58, 1.1), (0.62, -1.0, 1.58), (-0.62, -1.0, 1.58)], VIDRIO)
    ventanas(p, -0.855, [(-0.2, 0.78, 1.08, 1.5, (0, -0.34), -0.755), (-1.3, -0.3, 1.08, 1.5, (0.36, 0), -0.755)])
    # La franja, los paragolpes y las luces.
    for s in (-1, 1):
        p.caja((s * 0.975, 0, 0.66), (0.06, 3.9, 0.11), HUESO)
        p.cil((s * 0.62, 2.22, 0.7), 0.16, 0.06, 'fff3c4', rot=(90, 0, 0), alfa=L)
        p.caja((s * 0.62, -2.24, 0.76), (0.34, 0.06, 0.18), 'e2402f', alfa=L)
        p.caja((s * 0.98, 0.72, 1.12), (0.18, 0.14, 0.13), CARBON)
    p.caja((0, 2.2, 0.68), (0.8, 0.06, 0.2), CARBON)
    p.caja((0, 2.25, 0.44), (1.8, 0.16, 0.15), CROMO, bisel=0.04)
    p.caja((0, -2.27, 0.46), (1.8, 0.16, 0.15), CROMO, bisel=0.04)
    p.caja((0, -2.3, 0.62), (0.46, 0.03, 0.14), HUESO)
    # El cartel del techo.
    p.caja((0, -0.2, 1.68), (0.96, 0.3, 0.1), CARBON)
    p.caja((0, -0.2, 1.84), (0.9, 0.22, 0.26), CINTA, alfa=L)
    p.caja((0, -0.2, 0.3), (1.6, 3.4, 0.16), CARBON)
    p.cil((0.5, -2.34, 0.34), 0.05, 0.3, GRIS, rot=(90, 0, 0), lados=6)
    for x in (-0.84, 0.84):
        rueda(p, x, 1.38, 0.38, 0.26, True)
        rueda(p, x, -1.36, 0.38, 0.26)


@modelo('colectivo')
def _(p):
    # El trompudo: capot largo, guardabarros redondos y filete hasta en el paragolpes.
    p.carroceria([(3.62, 0.5, 0.56, 0.46, 0.72, 1.1, 1.42), (3.3, 0.66, 0.72, 0.56, 0.62, 1.2, 1.62), (2.3, 0.82, 0.9, 0.66, 0.58, 1.3, 1.78)], BLANCO, P)
    # La caja, con la cintura marcada: abajo del color del jugador, arriba hueso.
    p.carroceria([(2.34, 1.1, 1.18, 1.18, 0.55, 0.9, 1.62), (1.9, 1.2, 1.24, 1.24, 0.5, 0.9, 1.62), (-3.2, 1.2, 1.24, 1.24, 0.5, 0.9, 1.62), (-3.62, 1.02, 1.08, 1.08, 0.6, 0.9, 1.62)], BLANCO, P)
    p.carroceria([(2.34, 1.17, 1.15, 0.84, 1.62, 2.5, 2.82), (1.9, 1.235, 1.2, 0.96, 1.62, 2.56, 2.98), (-3.2, 1.235, 1.2, 0.96, 1.62, 2.56, 2.98), (-3.62, 1.07, 1.02, 0.8, 1.62, 2.46, 2.78)], HUESO)
    p.caja((0, -0.6, 3.0), (1.7, 4.8, 0.06), BLANCO, alfa=P)
    # Parabrisas partido, con su visera.
    for s in (-1, 1):
        q = [(s * 0.06, 2.36, 1.74), (s * 0.98, 2.36, 1.74), (s * 0.94, 2.355, 2.42), (s * 0.06, 2.355, 2.42)]
        p.plano(q if s < 0 else q[::-1], VIDRIO)
    p.caja((0, 2.5, 2.54), (2.0, 0.44, 0.07), ROJO, rot=(-14, 0, 0))
    p.caja((0, 2.36, 2.7), (1.3, 0.16, 0.26), CARBON)
    p.caja((0, 2.45, 2.7), (1.14, 0.02, 0.16), CINTA, alfa=L)
    ventanas(p, -1.235, [(y, y + 0.72, 1.74, 2.42, (0, 0), -1.215) for y in (1.32, 0.48, -0.36, -1.2, -2.04, -2.88)])
    p.plano([(-0.8, -3.635, 1.76), (0.8, -3.635, 1.76), (0.76, -3.625, 2.34), (-0.76, -3.625, 2.34)], VIDRIO)
    # Guardabarros: medio tambor sobre cada rueda.
    for s in (-1, 1):
        for y, r in ((2.86, 0.72), (-2.1, 0.7)):
            aro = [(r * math.cos(a * math.pi / 6), r * math.sin(a * math.pi / 6)) for a in range(7)]
            p.tubo([[(s * x, y + c, 0.52 + z) for c, z in aro] for x in (0.62 if y > 0 else 1.0, 1.2 if y > 0 else 1.3)], ROJO if y < 0 else BLANCO, 255 if y < 0 else P)
        # Faros grandes, estribo, espejo y el filete.
        p.cil((s * 0.82, 3.42, 1.34), 0.2, 0.2, CROMO, rot=(90, 0, 0))
        p.cil((s * 0.82, 3.54, 1.34), 0.17, 0.06, 'fff3c4', rot=(90, 0, 0), alfa=L)
        p.caja((s * 0.86, -3.6, 1.1), (0.22, 0.12, 0.2), 'e2402f', alfa=L)
        p.caja((s * 1.42, 2.3, 2.16), (0.12, 0.08, 0.4), CARBON)
        p.caja((s * 1.25, -0.6, 1.6), (0.04, 5.6, 0.09), CINTA)
        p.caja((s * 1.25, -0.2, 0.62), (0.04, 3.0, 0.08), CINTA)
        x = s * 1.262
        for y, sentido, tinte in ((1.05, 1, CINTA), (0.38, -1, HUESO), (-0.24, 1, HUESO), (-0.92, -1, CINTA)):
            p.firulete(x, y, 1.12, 0.66, sentido, tinte)
            p.firulete(x * 1.002, y + sentido * 0.2, 1.36, 0.26, -sentido, 'f6c7b0', vueltas=1.1, grueso=0.06, espejo=-1)
        # La flor del medio.
        for k in range(5):
            a = k * math.tau / 5
            p.cil((s * 1.27, 0.07 + math.cos(a) * 0.12, 1.16 + math.sin(a) * 0.12), 0.09, 0.02, 'f1ede6', rot=(0, 90, 0), lados=6)
        p.cil((s * 1.28, 0.07, 1.16), 0.07, 0.03, ROJO, rot=(0, 90, 0), lados=6)
    # Parrilla y paragolpes.
    p.caja((0, 3.6, 1.06), (0.74, 0.1, 0.72), CROMO, bisel=0.05)
    for k in range(4):
        p.caja((-0.24 + k * 0.16, 3.67, 1.06), (0.07, 0.03, 0.58), CARBON)
    p.caja((0, 3.72, 0.62), (2.1, 0.14, 0.2), CROMO, bisel=0.05)
    p.caja((0, 3.8, 0.62), (0.9, 0.02, 0.1), ROJO)
    p.caja((0, -3.72, 0.66), (2.1, 0.14, 0.2), CROMO, bisel=0.05)
    p.caja((0, -0.3, 0.52), (1.9, 6.2, 0.14), CARBON)
    for x in (-0.98, 0.98):
        rueda(p, x, 2.86, 0.52, 0.34, True, llanta=HUESO, centro=ROJO, lados=12)
        rueda(p, x * 1.03, -2.1, 0.52, 0.4, llanta=HUESO, centro=ROJO, lados=12)


@modelo('mudanza')
def _(p):
    # Un camión viejo con media casa atada con una soga.
    p.carroceria([(3.2, 0.86, 0.94, 0.72, 0.56, 1.0, 1.42), (2.5, 0.96, 1.04, 0.84, 0.54, 1.05, 1.62), (1.05, 1.0, 1.06, 0.98, 0.54, 1.05, 1.64)], BLANCO, P)
    p.carroceria([(2.36, 0.92, 0.9, 0.8, 1.6, 1.62, 1.66), (1.96, 0.96, 0.94, 0.82, 1.6, 2.1, 2.5), (1.08, 0.98, 0.95, 0.84, 1.6, 2.1, 2.54)], BLANCO, P)
    p.plano([(-0.8, 2.34, 1.72), (0.8, 2.34, 1.72), (0.72, 2.0, 2.42), (-0.72, 2.0, 2.42)][::-1], VIDRIO)
    ventanas(p, -0.985, [(1.24, 2.06, 1.7, 2.34, (0, -0.18), -0.9)])
    p.caja((0, 3.22, 1.0), (1.1, 0.1, 0.5), CARBON)
    for k in range(3):
        p.caja((0, 3.29, 0.86 + k * 0.15), (1.0, 0.03, 0.06), CROMO)
    p.caja((0, 3.36, 0.6), (2.1, 0.16, 0.24), CROMO, bisel=0.05)
    for s in (-1, 1):
        p.cil((s * 0.78, 3.24, 1.06), 0.16, 0.08, 'fff3c4', rot=(90, 0, 0), alfa=L)
        p.caja((s * 1.18, 2.1, 2.04), (0.16, 0.08, 0.42), CARBON)
        p.caja((s * 0.98, -3.3, 0.86), (0.24, 0.06, 0.18), 'e2402f', alfa=L)
        # Barandas de madera con su filete.
        for z in (1.2, 1.5):
            p.caja((s * 1.16, -1.12, z), (0.08, 4.2, 0.2), MADERA if z < 1.4 else 'a9713f')
        for y in (0.9, -0.4, -1.8, -3.12):
            p.caja((s * 1.2, y, 1.32), (0.08, 0.1, 0.66), '6a4226')
    p.caja((0, -1.12, 1.0), (2.36, 4.36, 0.16), '6a4226')
    p.caja((0, -3.2, 1.34), (2.3, 0.08, 0.5), MADERA)
    p.caja((0, -0.2, 0.62), (0.9, 6.0, 0.2), CARBON)
    # La casa: se sacude un poco en cada bache.
    p.articular((0, -1.1, 1.1), 3)
    p.caja((-0.5, 0.42, 1.98), (1.1, 0.8, 1.8), '9b5a33', bisel=0.04)  # ropero
    p.caja((-0.5, 0.0, 1.98), (0.03, 0.04, 1.6), '5b3218')
    p.caja((0.62, 0.42, 1.78), (0.84, 0.76, 1.4), BLANCO, bisel=0.08)  # heladera
    p.caja((0.62, 0.02, 2.02), (0.8, 0.04, 0.04), GRIS)
    p.caja((0.32, 0.0, 1.8), (0.05, 0.06, 0.4), GRIS)
    p.caja((0, -1.2, 1.34), (2.0, 1.0, 0.5), '3f7d78', bisel=0.08)  # sillón
    p.caja((0, -0.78, 1.72), (2.0, 0.3, 0.7), '3f7d78', bisel=0.08)
    for s in (-1, 1):
        p.caja((s * 0.94, -1.2, 1.62), (0.26, 1.0, 0.34), '35696a', bisel=0.06)
    p.caja((0, -2.3, 1.5), (1.9, 0.9, 0.8), 'c99a5a')  # cajas
    p.caja((-0.4, -2.3, 2.12), (0.9, 0.8, 0.46), 'dab072')
    p.caja((-0.4, -2.71, 2.12), (0.2, 0.02, 0.46), HUESO)
    p.caja((0.1, 0.3, 3.0), (1.9, 1.3, 0.26), HUESO, rot=(4, 0, 0), bisel=0.08)  # colchón
    for k in (-0.6, 0, 0.6):
        p.caja((k, 0.3, 3.0), (0.12, 1.32, 0.27), '7fa3c4', rot=(4, 0, 0))
    # La silla patas para arriba y la planta.
    p.caja((0.55, -2.2, 2.0), (0.6, 0.6, 0.08), ROJO)
    for a in (-0.25, 0.25):
        for b in (-0.25, 0.25):
            p.caja((0.55 + a, -2.2 + b, 2.32), (0.06, 0.06, 0.6), MADERA)
    p.cil((-0.4, -2.3, 2.5), 0.16, 0.3, 'b4532f', r2=0.22)
    for k in range(5):
        a = k * math.tau / 5
        p.cil((-0.4 + math.cos(a) * 0.18, -2.3 + math.sin(a) * 0.18, 2.92), 0.12, 0.6, '3f8a4a', rot=(math.degrees(-math.sin(a)) * 0.5, math.degrees(math.cos(a)) * 0.5, 0), lados=4, r2=0.0)
    p.caja((0, -0.5, 3.2), (1.6, 0.05, 0.05), CINTA)  # la soga
    for s in (-1, 1):
        p.caja((s * 0.98, -0.5, 2.3), (0.05, 0.05, 1.7), CINTA, rot=(0, s * -8, 0))
    p.fijo()
    for x in (-0.94, 0.94):
        rueda(p, x, 2.2, 0.5, 0.34, True, llanta=HUESO, centro=ROJO, lados=12)
        rueda(p, x * 1.02, -2.0, 0.5, 0.42, llanta=HUESO, centro=ROJO, lados=12)


@modelo('moto')
def _(p):
    # Una ciento diez, el que la maneja y la caja cuadrada.
    p.tubo([[(x, y, z) for x, z in ((-0.13, 0.5), (-0.17, 0.74), (0.17, 0.74), (0.13, 0.5))] for y in (0.36, -0.62)], CARBON)
    p.carroceria([(0.3, 0.12, 0.17, 0.1, 0.72, 0.9, 1.02), (-0.1, 0.14, 0.17, 0.12, 0.72, 0.86, 0.96), (-0.95, 0.12, 0.15, 0.1, 0.8, 0.9, 0.98)], BLANCO, P)
    p.caja((0, -0.4, 1.0), (0.3, 0.8, 0.1), CARBON, bisel=0.03)
    # Trompa y faro.
    p.caja((0, 0.66, 0.98), (0.4, 0.18, 0.5), BLANCO, rot=(18, 0, 0), alfa=P, bisel=0.05)
    p.cil((0, 0.78, 1.08), 0.13, 0.08, 'fff3c4', rot=(108, 0, 0), alfa=L)
    p.caja((0, 0.56, 1.28), (0.8, 0.07, 0.07), CARBON)
    p.caja((0, -1.0, 0.86), (0.2, 0.06, 0.1), 'e2402f', alfa=L)
    p.cil((0.2, -0.66, 0.5), 0.07, 0.8, CROMO, rot=(84, 0, 0), lados=6)
    p.caja((0, 0.86, 0.62), (0.08, 0.1, 0.6), CROMO, rot=(24, 0, 0))
    # El que maneja: campera hueso, casco del color del jugador.
    p.caja((0, -0.16, 1.4), (0.44, 0.3, 0.6), '34506b', rot=(-18, 0, 0), bisel=0.07)
    p.bola((0, 0.02, 1.86), (0.4, 0.44, 0.42), BLANCO, sub=2, alfa=P)
    p.caja((0, 0.2, 1.84), (0.32, 0.12, 0.16), CARBON, bisel=0.03)
    for s in (-1, 1):
        p.caja((s * 0.3, 0.2, 1.42), (0.13, 0.66, 0.13), '34506b', rot=(-22, 0, s * 8))
        p.bola((s * 0.36, 0.52, 1.3), 0.15, CARBON)
        p.caja((s * 0.19, 0.06, 0.92), (0.16, 0.56, 0.18), '2b2a30', rot=(-8, 0, 0))
        p.caja((s * 0.2, 0.26, 0.62), (0.14, 0.16, 0.5), '2b2a30')
        p.caja((s * 0.2, 0.32, 0.38), (0.15, 0.28, 0.1), HUESO)
    # La caja del reparto, con su sonrisa.
    p.caja((0, -0.82, 1.42), (0.66, 0.62, 0.64), BLANCO, alfa=P, bisel=0.05)
    p.caja((0, -0.82, 1.7), (0.69, 0.65, 0.08), HUESO)
    for x in (-0.12, 0.12):
        p.cil((x, -1.14, 1.48), 0.05, 0.02, HUESO, rot=(90, 0, 0), lados=6)
    for k in range(5):
        a = math.pi * (1.15 + k * 0.175)
        p.caja((math.cos(a) * 0.2, -1.14, 1.42 + math.sin(a) * 0.14), (0.1, 0.02, 0.05), HUESO, rot=(0, -math.degrees(a) + 90 + 180, 0))
    for y, d in ((0.94, True), (-0.78, False)):
        p.articular((0, y, 0.36), 2 if d else 1)
        p.cil((0, y, 0.36), 0.36, 0.15, GOMA, rot=(0, 90, 0), lados=12)
        for s in (-1, 1):
            p.cil((s * 0.08, y, 0.36), 0.22, 0.02, CROMO, rot=(0, 90, 0), lados=8)
            p.caja((s * 0.1, y, 0.36), (0.02, 0.42, 0.07), CINTA)
            p.caja((s * 0.1, y, 0.36), (0.02, 0.07, 0.42), CINTA)
        p.fijo()


# ───────────────────────── Lo que se cruza ─────────────────────────

@modelo('llama')
def _(p):
    lana, oscura = 'f3e6cf', 'c99a6a'
    p.bola((0, -0.05, 1.12), (0.74, 1.35, 0.78), lana, sub=2, ruido=0.05)
    # Las cintas y la manta, que es lo que se ve de lejos.
    p.caja((0, -0.08, 1.3), (0.8, 0.62, 0.46), ROJO, bisel=0.12)
    p.caja((0, -0.08, 1.3), (0.82, 0.14, 0.48), CINTA, bisel=0.12)
    p.bola((0, -0.72, 1.3), (0.24, 0.3, 0.24), lana)
    for k, (x, y) in enumerate(((-0.2, 0.38), (0.2, 0.38), (-0.2, -0.46), (0.2, -0.46))):
        p.articular((x, y, 0.95), 4)
        p.cil((x, y, 0.48), 0.1, 0.96, lana if k % 3 else oscura, lados=5, r2=0.15)
        p.caja((x, y + 0.03, 0.05), (0.18, 0.24, 0.1), CARBON)
    p.articular((0, 0.5, 1.3), 5)
    p.cil((0, 0.62, 1.68), 0.17, 0.95, lana, rot=(-14, 0, 0), lados=6, r2=0.13)
    p.caja((0, 0.82, 2.18), (0.3, 0.52, 0.3), lana, bisel=0.08)
    p.caja((0, 1.08, 2.12), (0.2, 0.16, 0.16), oscura, bisel=0.03)
    for s in (-1, 1):
        p.cil((s * 0.12, 0.7, 2.46), 0.07, 0.34, lana, lados=4, r2=0.02)
        p.cil((s * 0.14, 0.64, 2.36), 0.04, 0.14, ROJO, lados=4)
        p.caja((s * 0.155, 0.9, 2.24), (0.02, 0.08, 0.08), CARBON)
    p.fijo()


@modelo('cubierta')
def _(p):
    p.articular((0, 0, 0.55), 1)
    aro = []
    for k in range(10):
        a = k * math.tau / 10
        c, s = math.cos(a), math.sin(a)
        aro.append([(x, c * r, 0.55 + s * r) for x, r in ((-0.2, 0.3), (-0.2, 0.55), (0.2, 0.55), (0.2, 0.3))])
    p.tubo(aro + [aro[0]], GOMA, tapas=False)
    for k in range(5):
        a = k * math.tau / 5
        p.caja((0, math.cos(a) * 0.55, 0.55 + math.sin(a) * 0.55), (0.42, 0.1, 0.1), CINTA, rot=(math.degrees(a), 0, 0))
    p.fijo()


@modelo('tren')
def _(p):
    # Cruza de costado a la ruta: la trompa hacia +Y. Locomotora y dos vagones, 58 metros en total.
    z = 0.7
    p.carroceria([(0, 1.0, 1.2, 0.9, z, 1.6, 2.7), (-0.9, 1.35, 1.45, 1.2, z, 1.7, 3.6), (-13.6, 1.35, 1.45, 1.2, z, 1.7, 3.6), (-14, 1.3, 1.4, 1.1, z, 1.7, 3.5)], ROJO)
    p.plano([(-0.95, -0.42, 2.5), (0.95, -0.42, 2.5), (0.95, -0.82, 3.3), (-0.95, -0.82, 3.3)][::-1], VIDRIO)
    for s in (-1, 1):
        p.caja((s * 1.44, -7.2, 1.7), (0.08, 12.6, 0.5), HUESO)
        p.caja((s * 1.47, -7.2, 1.7), (0.06, 12.6, 0.14), CINTA)
        p.cil((s * 0.8, 0.02, 1.4), 0.2, 0.2, 'fff3c4', rot=(90, 0, 0), alfa=L)
    p.cil((0, -0.6, 3.5), 0.24, 0.5, 'fff3c4', rot=(90, 0, 0), alfa=L)
    p.caja((0, 0.1, 0.8), (2.7, 0.3, 0.5), CINTA)
    for v, tinte in enumerate(('2f6f8f', 'd98a2b')):
        a = -15.2 - v * 21.6
        p.carroceria([(a, 1.35, 1.42, 1.1, z, 1.7, 3.6), (a - 20.8, 1.35, 1.42, 1.1, z, 1.7, 3.6)], tinte)
        p.caja((0, a - 10.4, 3.64), (1.9, 20, 0.14), HUESO)
        p.caja((0, a + 0.6, 1.1), (0.5, 1.4, 0.3), CARBON)
        for s in (-1, 1):
            for k in range(8):
                p.caja((s * 1.33, a - 2 - k * 2.45, 2.6), (0.12, 1.6, 0.95), 'ffe2a0', alfa=L)
            p.caja((s * 1.42, a - 10.4, 1.5), (0.05, 20.4, 0.2), HUESO)
    for v in range(3):
        base = [0, -15.2, -36.8][v]
        for y in (base - 2, base - 3.8, base - 10.6, base - 12.4) if v == 0 else (base - 2.4, base - 4.2, base - 16.6, base - 18.4):
            for s in (-1, 1):
                p.cil((s * 0.9, y, 0.5), 0.5, 0.2, CARBON, rot=(0, 90, 0), lados=8)


@modelo('barrera')
def _(p):
    # El brazo del paso a nivel, acostado: el juego lo levanta girándolo por su pie.
    p.caja((0, 0, 0.5), (0.5, 0.5, 1.0), CARBON)
    p.articular((0, 0, 1.1), 1)
    p.caja((0, -0.5, 1.1), (0.34, 0.7, 0.4), GRIS)
    for k in range(6):
        p.caja((0, 0.9 + k * 1.3, 1.1), (0.12, 1.3, 0.22), ROJO if k % 2 else HUESO)
    p.cil((0, 7.9, 1.1), 0.16, 0.3, 'ff5a3c', rot=(90, 0, 0), alfa=L)
    p.fijo()


# ───────────────────────── Lo que hay al costado ─────────────────────────

def cardon(p, x, y, alto, brazos):
    v = lambda f: '6f8f4a' if f.normal.x > -0.2 else '5d7c40'
    p.cil((x, y, alto / 2), 0.34, alto, v, lados=7, r2=0.3)
    p.cil((x, y, alto + 0.12), 0.3, 0.26, v, lados=7, r2=0.1)
    for a, z, h in brazos:
        c, s = math.cos(a), math.sin(a)
        p.cil((x + c * 0.5, y + s * 0.5, z), 0.22, 0.7, v, rot=(math.degrees(math.pi / 2) * -s, math.degrees(math.pi / 2) * c, 0), lados=6)
        p.cil((x + c * 0.86, y + s * 0.86, z + h / 2 - 0.1), 0.23, h, v, lados=6, r2=0.2)
        p.cil((x + c * 0.86, y + s * 0.86, z + h), 0.2, 0.2, 'f0d9e6', lados=6, r2=0.06)
    p.cil((x, y, alto + 0.3), 0.16, 0.16, 'f0d9e6', lados=6, r2=0.05)


@modelo('cardon1')
def _(p):
    cardon(p, 0, 0, 5.2, [(0.2, 2.2, 1.7), (3.3, 2.9, 1.5)])


@modelo('cardon2')
def _(p):
    cardon(p, 0, 0, 3.6, [(1.2, 1.7, 1.2)])


@modelo('cardon3')
def _(p):
    cardon(p, 0, 0, 6.4, [(0.6, 2.6, 2.4), (2.7, 3.4, 1.9), (4.6, 2.1, 1.6)])


@modelo('piedra')
def _(p):
    p.bola((0, 0, 0.5), (2.6, 2.0, 1.7), 'b98a5e', sub=1, ruido=0.18)
    p.bola((1.3, 0.6, 0.2), (1.1, 1.2, 0.9), 'a87850', sub=1, ruido=0.18)


@modelo('apacheta')
def _(p):
    # El montón de piedras con sus cintas: al pasar se deja una.
    for k in range(6):
        r = 1.5 - k * 0.22
        p.cil((random.uniform(-0.1, 0.1), random.uniform(-0.1, 0.1), 0.25 + k * 0.42), r, 0.46, ['b98a5e', '9c7250', 'cda176'][k % 3], lados=6, r2=r * 0.86, rot=(0, 0, k * 23))
    p.cil((0, 0, 3.4), 0.05, 2.0, MADERA, lados=4)
    for k, c in enumerate((ROJO, CINTA, '2f8f8a', 'b84f8e')):
        p.caja((0.36, 0, 4.2 - k * 0.24), (0.7, 0.03, 0.16), c, rot=(0, 10 + k * 6, 0))


@modelo('adobe')
def _(p):
    p.caja((0, 0, 1.4), (6.4, 4.2, 2.8), 'c98f5c', punta=0.97)
    p.caja((0, 0, 2.9), (6.8, 4.6, 0.24), '8a5a34')
    p.caja((0, 0, 3.08), (6.6, 4.4, 0.16), 'd9b27c')
    p.caja((2.0, 1.4, 3.7), (0.7, 0.7, 1.2), 'b97e4e')
    p.caja((-0.4, 2.1, 1.05), (1.1, 0.12, 2.1), '2f7f86')
    for x in (-2.2, 1.7):
        p.caja((x, 2.1, 1.6), (0.9, 0.12, 0.9), '4a2f22')
        p.caja((x, 2.15, 1.6), (0.1, 0.1, 0.9), '2f7f86')
    p.caja((3.6, 0.8, 0.9), (0.9, 1.6, 0.16), MADERA)


@modelo('capilla')
def _(p):
    p.caja((0, 0, 2.2), (4.6, 8.0, 4.4), HUESO, punta=0.98)
    p.tubo([[(-2.6, y, 4.3), (2.6, y, 4.3), (0, y, 6.2)] for y in (4.2, -4.2)], 'b4532f')
    p.caja((0, 4.4, 3.6), (2.3, 1.9, 7.2), HUESO, punta=0.95)
    p.tubo([[(-1.3, y, 7.1), (1.3, y, 7.1), (0, 4.4, 9.0)] for y in (5.6, 3.2)], 'b4532f')
    p.caja((0, 5.3, 6.0), (0.9, 0.2, 1.2), '4a2f22')
    p.bola((0, 5.2, 6.0), (0.6, 0.6, 0.7), CINTA)
    p.caja((0, 5.38, 1.3), (1.3, 0.16, 2.6), '2f7f86')
    p.caja((0, 4.4, 9.5), (0.12, 0.12, 1.3), CARBON)
    p.caja((0, 4.4, 9.6), (0.7, 0.12, 0.12), CARBON)


@modelo('viaducto')
def _(p):
    # Un arco del viaducto de chapa: el juego pone varios en fila. Va a lo largo de X, 24 metros.
    for s in (-1, 1):
        for x in (-12, 12):
            p.caja((x + (0.9 if x < 0 else -0.9), s * 1.9, 11), (0.7, 0.7, 22), '7d4a45', rot=(s * 4.5, 0, 0))
        p.caja((0, s * 1.5, 21.4), (24, 0.5, 1.4), '94554d')
        for k in range(6):
            p.caja((-10 + k * 4, s * 1.52, 20.2), (0.4, 0.36, 3.2), '7d4a45', rot=(0, 45 if k % 2 else -45, 0))
        p.caja((0, s * 1.5, 19.0), (24, 0.4, 0.5), '94554d')
    for z in (4, 9, 14):
        for x in (-11.1, 11.1):
            p.caja((x, 0, z), (0.5, 3.8, 0.5), '94554d')
    p.caja((0, 0, 22.3), (24, 4.0, 0.4), '5b3a3a')


@modelo('jacaranda')
def _(p):
    p.cil((0, 0, 1.5), 0.32, 3.0, '6d5148', lados=6, r2=0.22)
    p.cil((0.5, 0, 3.2), 0.18, 1.6, '6d5148', lados=5, r2=0.1, rot=(0, 40, 0))
    p.cil((-0.5, 0.1, 3.2), 0.18, 1.6, '6d5148', lados=5, r2=0.1, rot=(0, -40, 0))
    for x, y, z, r, c in ((0, 0, 4.9, 3.6, '8f6fc4'), (1.5, 0.6, 4.2, 2.6, '7f5fb8'), (-1.6, -0.3, 4.3, 2.8, '9a7bcf'), (0.2, -1.5, 4.2, 2.4, '7f5fb8'), (0.1, 1.5, 4.5, 2.3, '9a7bcf')):
        p.bola((x, y, z), (r, r, r * 0.72), c, sub=1, ruido=0.08)


@modelo('petalos')
def _(p):
    # La alfombra que dejan en el piso.
    for k in range(16):
        a, r = random.uniform(0, math.tau), 3.4 * math.sqrt(random.random())
        x, y, t = math.cos(a) * r, math.sin(a) * r, random.uniform(0.2, 0.5)
        p.plano([(x - t, y - t * 0.6, 0.05), (x + t, y - t * 0.4, 0.05), (x + t * 0.5, y + t, 0.05)], 'a98bd8')


@modelo('palmera')
def _(p):
    x = z = 0.0
    for k in range(4):
        p.cil((x + 0.12, 0, z + 0.92), 0.24 - k * 0.026, 1.9, '9a7350' if k % 2 else '866141', lados=5, rot=(0, 4 + k * 2.4, 0))
        z += 1.8
        x += 0.13 + k * 0.08
    for k in range(9):
        a = k * math.tau / 9
        c, s, t = math.cos(a), math.sin(a), 0.42
        q = [(0, 0), (1.5, 0.45), (2.9, -0.7)]
        for (r0, h0), (r1, h1), w0, w1 in ((q[0], q[1], 0.12, t), (q[1], q[2], t, 0.04)):
            A, B = (x + c * r0, s * r0, z + h0), (x + c * r1, s * r1, z + h1)
            for m, col in ((1, '4f9a56'), (-1, '3c8049')):
                p.plano([A, B, (B[0] - s * w1 * m, B[1] + c * w1 * m, B[2] - w1 * 0.5), (A[0] - s * w0 * m, A[1] + c * w0 * m, A[2] - w0 * 0.5)][::m], col)
    for a in (0, 2, 4):
        p.bola((x + math.cos(a) * 0.3, math.sin(a) * 0.3, z - 0.2), 0.34, '7a5230')


@modelo('carrito')
def _(p):
    # El carrito de los choripanes: humo aparte, lo pone el juego.
    p.caja((0, 0, 1.2), (3.4, 1.7, 1.5), ROJO, bisel=0.08)
    p.caja((0, 0.9, 1.75), (3.6, 0.5, 0.12), HUESO)
    for k in range(7):
        p.caja((-1.5 + k * 0.5, 0.87, 1.1), (0.26, 0.03, 1.1), HUESO if k % 2 else ROJO)
    for s in (-1, 1):
        p.cil((s * 1.1, 0.7, 0.4), 0.4, 0.14, CARBON, rot=(90, 0, 0), lados=10)
        p.cil((s * 1.5, 0.6, 2.6), 0.05, 1.8, CROMO, lados=5)
        p.cil((s * 1.5, -0.6, 2.6), 0.05, 1.8, CROMO, lados=5)
    for k in range(8):
        p.caja((-1.75 + k * 0.5, 0.1, 3.5), (0.5, 2.6, 0.08), HUESO if k % 2 else ROJO, rot=(-9, 0, 0))
    p.caja((0.7, 0, 2.05), (1.2, 0.9, 0.2), CARBON)
    for k in range(4):
        p.cil((0.3 + k * 0.26, 0, 2.2), 0.07, 0.6, 'a3452c', rot=(90, 0, 0), lados=6)
    p.cil((-0.9, 0, 2.2), 0.08, 0.4, CINTA, lados=6, r2=0.04)
    p.cil((-0.6, 0, 2.2), 0.08, 0.4, ROJO, lados=6, r2=0.04)


@modelo('sombrilla')
def _(p):
    p.cil((0, 0, 1.3), 0.05, 2.6, HUESO, lados=5)
    n = 8
    for k in range(n):
        a, b = k * math.tau / n, (k + 1) * math.tau / n
        A, B, T = (math.cos(a) * 1.5, math.sin(a) * 1.5, 2.2), (math.cos(b) * 1.5, math.sin(b) * 1.5, 2.2), (0, 0, 2.95)
        p.plano([A, B, T], CINTA if k % 2 else HUESO)
        p.plano([B, A, (0, 0, 2.8)], 'b98a4a')
    p.cil((0, 0, 0.72), 0.55, 0.08, HUESO, lados=8)
    for k in range(3):
        a = k * math.tau / 3 + 0.4
        p.cil((math.cos(a), math.sin(a), 0.25), 0.22, 0.5, ROJO, lados=6)


@modelo('farol')
def _(p):
    p.cil((0, 0, 0.3), 0.26, 0.6, '2d4a4a', lados=6, r2=0.14)
    p.cil((0, 0, 2.9), 0.08, 5.0, '2d4a4a', lados=5)
    p.caja((0, 0, 5.2), (1.7, 0.1, 0.1), '2d4a4a')
    for x in (-0.8, 0, 0.8):
        p.bola((x, 0, 5.55 if x else 5.8), 0.46, 'fff3c4', alfa=L)


@modelo('baranda')
def _(p):
    # Cuatro metros de murallón con balaustres.
    p.caja((0, 0, 0.12), (4.02, 0.5, 0.24), 'd8cbb2')
    p.caja((0, 0, 1.08), (4.02, 0.44, 0.18), HUESO)
    p.caja((-1.9, 0, 0.62), (0.4, 0.5, 1.24), HUESO)
    for k in range(4):
        x = -1.2 + k * 0.76
        for m in (-1, 1):
            p.plano([(x + 0.15 * m, 0.12 * m, 0.24), (x - 0.15 * m, 0.12 * m, 0.24), (x - 0.09 * m, 0.12 * m, 0.99), (x + 0.09 * m, 0.12 * m, 0.99)], 'e2d7c2')


@modelo('edificio1')
def _(p):
    p.caja((0, 0, 14), (12, 10, 28), 'd9c4a4')
    p.caja((0, 0, 28.6), (9, 7, 3), 'c9b08c')
    # Cada ventana es una cara sola, apenas despegada: de lejos se ve igual y cuesta la sexta parte.
    for z in range(8):
        lo, hi = 2.15 + z * 3.2, 3.85 + z * 3.2
        for m in (-1, 1):
            for x in range(4):
                c = -4.2 + x * 2.8
                p.plano([(c + 0.75 * m, 5.06 * m, lo), (c - 0.75 * m, 5.06 * m, lo), (c - 0.75 * m, 5.06 * m, hi), (c + 0.75 * m, 5.06 * m, hi)], '4f7f8f')
            for y in range(3):
                c = -3 + y * 3
                p.plano([(6.06 * m, c - 0.75 * m, lo), (6.06 * m, c + 0.75 * m, lo), (6.06 * m, c + 0.75 * m, hi), (6.06 * m, c - 0.75 * m, hi)], '4f7f8f')


@modelo('edificio2')
def _(p):
    p.caja((0, 0, 9), (16, 11, 18), 'c9735a')
    p.caja((0, 0, 18.4), (16.6, 11.6, 0.9), HUESO)
    p.cil((5, 0, 21), 2.6, 5, 'c9735a', lados=8)
    p.cil((5, 0, 25.5), 2.9, 4, '4f8f86', lados=8, r2=0.2)
    for z in range(5):
        for s in (-1, 1):
            p.caja((0, s * 5.55, 2.6 + z * 3.4), (14, 0.12, 1.5), '35505f')
            p.caja((0, s * 5.7, 1.6 + z * 3.4), (15, 0.5, 0.3), HUESO)


@modelo('edificio3')
def _(p):
    p.caja((0, 0, 20), (9, 9, 40), '8fb3b8')
    for k in range(9):
        p.caja((0, 0, 3 + k * 4.2), (9.3, 9.3, 0.8), HUESO)
    p.caja((0, 0, 41), (5, 5, 3), HUESO)
    p.cil((0, 0, 46), 0.2, 8, ROJO, lados=4, r2=0.05)


@modelo('avion')
def _(p):
    p.carroceria([(7.5, 0.1, 0.2, 0.1, -0.1, 0, 0.1), (6, 0.5, 0.8, 0.5, -0.7, 0, 0.7), (-3, 0.6, 0.95, 0.6, -0.8, 0, 0.8), (-8, 0.1, 0.2, 0.1, 0.4, 0.6, 0.8)], HUESO)
    p.plano([(-0.8, 2.2, -0.2), (-9.5, -1.6, 0.2), (-9.5, -2.8, 0.2), (-0.8, -1.2, -0.2)], '9fc3d4')
    p.plano([(-0.8, 2.2, -0.2), (-9.5, -1.6, 0.2), (-9.5, -2.8, 0.2), (-0.8, -1.2, -0.2)][::-1], '7fa3b8')
    p.plano([(0.8, 2.2, -0.2), (9.5, -1.6, 0.2), (9.5, -2.8, 0.2), (0.8, -1.2, -0.2)], '7fa3b8')
    p.plano([(0.8, 2.2, -0.2), (9.5, -1.6, 0.2), (9.5, -2.8, 0.2), (0.8, -1.2, -0.2)][::-1], '9fc3d4')
    p.caja((0, -7.0, 2.0), (0.2, 1.8, 2.8), '2f6f8f', rot=(20, 0, 0))
    p.caja((0, -7.4, 0.8), (5, 1.1, 0.14), '9fc3d4')
    for s in (-1, 1):
        p.cil((s * 3.4, 1.0, -0.6), 0.45, 1.8, CINTA, rot=(90, 0, 0), lados=8)


@modelo('bote')
def _(p):
    p.tubo([[(-w, y, 0.9), (w, y, 0.9), (w * 0.5, y, -0.4), (-w * 0.5, y, -0.4)] for y, w in ((4.4, 0.06), (2.4, 1.1), (-3, 1.3), (-3.6, 1.1))], ROJO)
    p.caja((0, -0.2, 0.95), (2.2, 5.6, 0.12), HUESO)
    p.caja((0, -1.4, 1.7), (1.5, 1.8, 1.4), HUESO)
    p.caja((0, -0.46, 1.9), (1.3, 0.06, 0.6), VIDRIO)
    p.cil((0, 0.8, 3.4), 0.07, 5, MADERA, lados=5)
    p.plano([(0, 0.7, 5.7), (0, 0.7, 1.7), (0, -2.8, 1.9)], HUESO)
    p.plano([(0, 0.7, 5.7), (0, 0.7, 1.7), (0, -2.8, 1.9)][::-1], 'dccfb6')
    p.plano([(0, 0.9, 5.4), (0, 0.9, 1.6), (0, 3.6, 1.3)][::-1], CINTA)
    p.plano([(0, 0.9, 5.4), (0, 0.9, 1.6), (0, 3.6, 1.3)], 'c98f2b')


def arbol(p, alto, copas, tronco='5b3b2c'):
    p.cil((0, 0, alto * 0.4), 0.34, alto * 0.8, tronco, lados=5, r2=0.2)
    for x, y, z, r, a, c in copas:
        p.bola((x, y, z), (r, r, r * a), c, sub=1, ruido=0.12)


@modelo('selva1')
def _(p):
    arbol(p, 9, [(0, 0, 8.4, 6.0, 0.6, '2f7a4a'), (1.9, 0.8, 7.2, 4.2, 0.6, '25683f'), (-2.0, -0.6, 7.4, 4.4, 0.55, '3a8a50')])


@modelo('selva2')
def _(p):
    arbol(p, 13, [(0, 0, 12.4, 7.0, 0.4, '2a7045'), (0.6, 0.4, 10.4, 5.0, 0.4, '1f5d39')], tronco='6d4a34')
    # Lianas.
    for k in range(4):
        a = k * 1.7
        p.cil((math.cos(a) * 2.2, math.sin(a) * 2.2, 9.4), 0.06, 4.6, '3a8a50', lados=3)


@modelo('selva3')
def _(p):
    for x, y, z, r in ((0, 0, 0.9, 2.8), (1.5, 0.7, 0.7, 2.1), (-1.4, 0.4, 0.8, 2.2)):
        p.bola((x, y, z), (r, r, r * 0.8), random.choice(('2f7a4a', '3f9452', '25683f')), sub=1, ruido=0.12)
    for k in range(3):
        p.bola((-1 + k * 0.9, -0.9, 1.6 + (k % 2) * 0.5), 0.36, ('e0523a', CINTA, 'e58ab0')[k])


@modelo('helecho')
def _(p):
    for k in range(8):
        a = k * math.tau / 8 + 0.2
        c, s = math.cos(a), math.sin(a)
        A, B, C = (0, 0, 0.2), (c * 1.1, s * 1.1, 1.3), (c * 2.3, s * 2.3, 0.5)
        for m in (1, -1):
            w = 0.34 * m
            col = '4fa35a' if m > 0 else '3a8a4c'
            p.plano([A, (B[0], B[1], B[2]), (B[0] - s * w, B[1] + c * w, B[2] - 0.12)][::m], col)
            p.plano([B, C, (B[0] - s * w, B[1] + c * w, B[2] - 0.12)][::m], col)


@modelo('yerba')
def _(p):
    # Una hilera de yerbales: diez metros.
    for k in range(6):
        p.bola((0, -4.2 + k * 1.7, 0.6), (1.4, 1.8, 1.4), '4f9a56' if k % 2 else '458c4d', sub=1, ruido=0.1)


@modelo('rancho')
def _(p):
    for x in (-2.6, 2.6):
        for y in (-1.8, 1.8):
            p.cil((x, y, 0.8), 0.14, 1.6, '5b3b2c', lados=5)
    p.caja((0, 0, 1.6), (6.0, 4.4, 0.2), '7a5236')
    p.caja((0, -0.4, 2.9), (5.0, 3.2, 2.5), '3f8f86')
    p.tubo([[(x, -2.8, 4.0), (x, 2.8, 4.0), (x, 0, 5.8)] for x in (-3.4, 3.4)], 'b4532f')
    p.caja((-0.9, 1.22, 2.7), (1.0, 0.08, 2.0), HUESO)
    p.caja((1.2, 1.22, 3.0), (1.1, 0.08, 0.9), 'f3d58a')
    p.caja((0, 2.0, 2.1), (6.0, 0.08, 0.12), HUESO)


@modelo('tucan')
def _(p):
    p.bola((0, 0, 0), (0.44, 0.9, 0.44), CARBON, sub=1)
    p.bola((0, 0.42, 0.14), (0.3, 0.32, 0.3), HUESO, sub=1)
    p.caja((0, 0.8, 0.1), (0.14, 0.56, 0.2), 'f08a24', bisel=0.04)
    p.caja((0, -0.62, 0), (0.3, 0.5, 0.05), ROJO)
    for s in (-1, 1):
        p.articular((s * 0.16, 0, 0.1), 4 if s > 0 else 5)
        q = [(s * 0.16, 0.26, 0.1), (s * 1.3, 0.0, 0.1), (s * 0.16, -0.34, 0.1)]
        p.plano(q, '2a2930')
        p.plano(q[::-1], '2a2930')
    p.fijo()


@modelo('lenga')
def _(p):
    # Un árbol bandera: el viento lo peinó para un solo lado.
    p.cil((0.3, 0, 1.2), 0.24, 2.6, '4a3a3a', lados=5, r2=0.16, rot=(0, 16, 0))
    p.cil((1.0, 0, 2.7), 0.15, 1.6, '4a3a3a', lados=5, r2=0.08, rot=(0, 52, 0))
    for x, z, r, c in ((1.4, 3.1, 2.4, '35606a'), (2.6, 3.4, 1.9, '2c525d'), (3.6, 3.5, 1.2, '35606a')):
        p.bola((x, 0, z), (r * 1.25, r, r * 0.42), c, sub=1, ruido=0.12)
        p.bola((x, 0, z + r * 0.14), (r * 1.1, r * 0.84, r * 0.3), 'e9f0f6', sub=1, ruido=0.1)


@modelo('pino')
def _(p):
    p.cil((0, 0, 0.6), 0.24, 1.2, '4a3a3a', lados=5)
    for k in range(3):
        r = 1.9 - k * 0.5
        p.cil((0, 0, 1.9 + k * 1.35), r, 1.9, '2c525d' if k % 2 else '24464f', lados=7, r2=r * 0.16)
        p.cil((0, 0, 2.35 + k * 1.35), r * 0.62, 1.02, 'e9f0f6', lados=7, r2=r * 0.1)


@modelo('faro')
def _(p):
    p.cil((0, 0, 0.9), 4.2, 1.8, '6b7488', lados=8, r2=3.4)
    for k in range(5):
        r = 2.0 - k * 0.2
        p.cil((0, 0, 3.0 + k * 2.4), r, 2.4, ROJO if k % 2 == 0 else HUESO, lados=10, r2=r - 0.2)
    p.cil((0, 0, 14.0), 1.7, 0.3, CARBON, lados=10)
    p.cil((0, 0, 15.0), 0.9, 1.8, 'fff0b0', lados=8, alfa=L)
    p.cil((0, 0, 16.5), 1.3, 1.3, ROJO, lados=8, r2=0.1)


@modelo('chapa1')
def _(p):
    # Las casitas de chapa de colores, una distinta de otra.
    p.caja((0, 0, 1.7), (6, 5, 3.4), 'd8503c')
    p.tubo([[(-3.4, y, 3.3), (3.4, y, 3.3), (0, y, 5.9)] for y in (2.8, -2.8)], 'e9f0f6')
    p.caja((-1.2, 2.52, 1.2), (1.1, 0.1, 2.3), HUESO)
    p.caja((1.3, 2.52, 1.9), (1.3, 0.1, 1.2), 'ffd98a', alfa=L)
    p.caja((1.9, -0.8, 5.4), (0.6, 0.6, 1.6), GRIS)


@modelo('chapa2')
def _(p):
    p.caja((0, 0, 2.3), (5, 5.4, 4.6), '3f7fa6')
    p.tubo([[(-2.9, y, 4.5), (2.9, y, 4.5), (0, y, 7.4)] for y in (3.0, -3.0)], 'e9f0f6')
    p.caja((0, 2.72, 1.2), (1.1, 0.1, 2.3), HUESO)
    for x in (-1.4, 1.4):
        p.caja((x, 2.72, 3.4), (0.9, 0.1, 1.1), 'ffd98a', alfa=L)


@modelo('pinguino')
def _(p):
    p.bola((0, 0, 0.62), (0.62, 0.56, 1.1), CARBON, sub=1)
    p.bola((0, 0.1, 0.56), (0.46, 0.46, 0.9), HUESO, sub=1)
    p.bola((0, 0.02, 1.2), (0.4, 0.42, 0.4), CARBON, sub=1)
    p.cil((0, 0.28, 1.2), 0.08, 0.24, CINTA, rot=(-90, 0, 0), lados=4, r2=0.01)
    for s in (-1, 1):
        p.caja((s * 0.32, 0, 0.7), (0.07, 0.26, 0.62), CARBON, rot=(0, s * -20, 0))
        p.caja((s * 0.14, 0.14, 0.04), (0.18, 0.3, 0.08), CINTA)


@modelo('barco')
def _(p):
    p.tubo([[(-w, y, 3.4 + (0.9 if y > 9 else 0)), (w, y, 3.4 + (0.9 if y > 9 else 0)), (w * 0.6, y, -0.5), (-w * 0.6, y, -0.5)] for y, w in ((15, 0.1), (9.5, 3.0), (-11, 3.4), (-13, 3.0))], 'b93a2f')
    p.caja((0, -6, 5.4), (5.2, 7, 4), HUESO)
    p.caja((0, -5.4, 8.2), (4.0, 4.4, 1.8), HUESO)
    p.caja((0, -3.1, 8.3), (3.6, 0.1, 0.9), 'ffd98a', alfa=L)
    p.cil((0, -7.6, 10), 0.9, 2.6, CINTA, lados=8)
    for k in range(3):
        p.caja((0, 7.5 - k * 4, 4.4), (4, 3.2, 2), ('3f7fa6', CINTA, '4f8f86')[k])
    for s in (-1, 1):
        for k in range(4):
            p.cil((s * 2.65, -8.6 + k * 1.7, 5.6), 0.36, 0.1, 'ffd98a', rot=(0, 90, 0), lados=6, alfa=L)


# Lo que tienen todos los circuitos.

@modelo('arco')
def _(p):
    # El de la largada. El cartel lo pinta el juego.
    for s in (-1, 1):
        x = s * 10.4
        p.caja((x, 0, 0.5), (2.2, 2.2, 1.0), CARBON)
        for k in range(6):
            p.caja((x, 0, 1.6 + k * 1.2), (1.2, 1.2, 1.2), HUESO if k % 2 else ROJO)
        p.bola((x, 0, 9.3), 1.5, CINTA, sub=2)
    p.caja((0, 0, 7.4), (20.2, 0.6, 2.6), CARBON)
    for k in range(20):
        p.caja((-9.5 + k, 0, 5.8), (1, 0.5, 0.5), HUESO if k % 2 else CARBON)
    for k in range(9):
        p.plano([(-9.6 + k * 2.4, 0, 8.7), (-8.4 + k * 2.4, 0, 8.7), (-9.0 + k * 2.4, 0, 10.2)], (ROJO, CINTA, HUESO)[k % 3])
        p.plano([(-9.6 + k * 2.4, 0, 8.7), (-8.4 + k * 2.4, 0, 8.7), (-9.0 + k * 2.4, 0, 10.2)][::-1], (ROJO, CINTA, HUESO)[k % 3])


@modelo('flecha')
def _(p):
    # El cartel de curva: apunta hacia -X (a la izquierda de quien viene). Mira hacia -Y.
    for x in (-0.8, 0.8):
        p.caja((x, 0.08, 0.7), (0.12, 0.1, 1.4), CARBON)
    p.caja((0, 0, 1.5), (2.3, 0.1, 1.5), CARBON)
    for k in range(2):
        x = -0.3 + k * 0.95
        for m in (1, -1):
            q = [(x - 0.5, -0.06, 1.5), (x + 0.05, -0.06, 1.5), (x + 0.5, -0.06, 1.5 + 0.58 * m), (x - 0.05, -0.06, 1.5 + 0.58 * m)]
            p.plano(q if m > 0 else q[::-1], CINTA)


@modelo('gente')
def _(p):
    # Un grupo de la tribuna: seis personas que saltan. Cada una es una pieza y el juego las mueve a destiempo.
    tonos = [ROJO, CINTA, '2f8f8a', HUESO, '3f6fa6', 'b84f8e']
    for k in range(6):
        x, y = -2.5 + k, (k % 2) * 0.8 - 0.4
        p.articular((x, y, k / 6), 6)
        p.caja((x, y, 0.4), (0.36, 0.26, 0.8), '3a3140')
        p.caja((x, y, 1.1), (0.5, 0.32, 0.7), tonos[k])
        p.bola((x, y, 1.66), 0.4, ('e0ab7a', 'c98a5c', 'f0c79c')[k % 3])
        for s in (-1, 1):
            p.caja((x + s * 0.36, y, 1.62), (0.13, 0.14, 0.7), tonos[k], rot=(0, s * 24, 0))
    p.fijo()


@modelo('globo')
def _(p):
    n = 10
    aros = [(0, 0.5), (1.4, 2.2), (3.6, 3.5), (6.0, 3.8), (8.2, 2.9), (9.4, 1.2)]
    for (z0, r0), (z1, r1) in zip(aros, aros[1:]):
        for k in range(n):
            a, b = k * math.tau / n, (k + 1) * math.tau / n
            p.plano([(math.cos(a) * r0, math.sin(a) * r0, z0 + 3), (math.cos(b) * r0, math.sin(b) * r0, z0 + 3), (math.cos(b) * r1, math.sin(b) * r1, z1 + 3), (math.cos(a) * r1, math.sin(a) * r1, z1 + 3)], ROJO if k % 2 else HUESO)
    p.plano([(math.cos(k * math.tau / n) * 1.2, math.sin(k * math.tau / n) * 1.2, 12.4) for k in range(n)], CINTA)
    p.caja((0, 0, 0.7), (1.3, 1.3, 1.1), MADERA)
    for a in (-0.55, 0.55):
        for b in (-0.55, 0.55):
            p.caja((a, b, 2.1), (0.05, 0.05, 1.9), CARBON)


# ───────────────────────── El archivo ─────────────────────────

def guardar():
    indice, crudo, triangulos = {}, bytearray(), 0
    for nombre, p in MODELOS.items():
        vs, ids, ya = [], [], {}
        tope = max(max(abs(c) for c in v) for cara, *_ in p.caras for v in cara) * 1.001
        for cara, col, alfa, eje in p.caras:
            n = Vector((0, 0, 0))
            for i, v in enumerate(cara):  # Newell: vale para cualquier polígono plano.
                w = cara[(i + 1) % len(cara)]
                n += Vector(((v.y - w.y) * (v.z + w.z), (v.z - w.z) * (v.x + w.x), (v.x - w.x) * (v.y + w.y)))
            if n.length < 1e-9:
                continue
            n.normalize()
            caras = []
            for v in cara:
                # De Blender al juego: x a la izquierda, y arriba, z hacia adelante.
                q = tuple(round(c / tope * 32767) for c in (-v.x, v.z, v.y))
                clave = (*q, *(round(c * 127) for c in (-n.x, n.z, n.y)), eje, *col, alfa)
                if clave not in ya:
                    ya[clave] = len(vs)
                    vs.append(clave)
                caras.append(ya[clave])
            for i in range(1, len(caras) - 1):
                if len({caras[0], caras[i], caras[i + 1]}) == 3:
                    ids += [caras[0], caras[i], caras[i + 1]]
        while len(crudo) % 4:
            crudo.append(0)
        desde = len(crudo)
        for v in vs:
            crudo += struct.pack('<3h3bB4B2x', *v)
        indice[nombre] = {'v': [desde, len(vs)], 'i': [len(crudo), len(ids)], 'e': round(tope, 5), 'ejes': [[round(-x, 4), round(z, 4), round(y, 4), t] for x, y, z, t in p.ejes]}
        crudo += struct.pack(f'<{len(ids)}H', *ids)
        triangulos += len(ids) // 3
        print(f'  {nombre}: {len(ids) // 3} triángulos, {len(vs)} vértices')
    cabeza = json.dumps(indice, separators=(',', ':')).encode()
    cabeza += b' ' * (-len(cabeza) % 4)
    with open(OUT, 'wb') as f:
        f.write(struct.pack('<I', len(cabeza)) + cabeza + crudo)
    print(f'premio: {len(MODELOS)} modelos, {triangulos} triángulos, {(len(cabeza) + len(crudo)) // 1024} kB')


guardar()
