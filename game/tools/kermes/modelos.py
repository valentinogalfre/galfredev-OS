"""
Modela en Blender, por código, toda la kermés y la guarda en un solo archivo:

  blender -b -P modelos.py -- ../../src/assets/kermes.glb

Cada cara lleva dos cosas: su lugar en el atlas de texturas (kermes-atlas.jpg, ver atlas.py) y un color
en el vértice (_COL). El color es el tinte de la pieza multiplicado por la luz, que se calcula acá una sola
vez: en el proyector no hay luces. Alfa 0 en el color marca lo que se pinta del color del jugador.
Todo mira hacia -Y de Blender, con el origen en el piso.
"""
import math, random, sys
import bpy, bmesh
from mathutils import Matrix, Vector, Euler

OUT = sys.argv[sys.argv.index('--') + 1]
random.seed(11)
TILES = ['hueso', 'cruda', 'oscura', 'gris', 'chapa', 'roja', 'afiche', 'piedra', 'lata', 'agua', 'tierra', 'tela', 'liso', 'azul', 'oro', 'liso2']
HUESO, CINTA, CARBON, BLANCO = 'fff4e0', 'f2b134', '2a2030', 'ffffff'
ROJO, AZUL, VERDE, NEGRO, MARRON, PIEL = 'd8303f', '3b7fc4', '4fa35a', '1d1720', '5a3a22', 'f3c79c'
CALIDA = Vector((1.0, 0.76, 0.42))
NOCHE = Vector((0.40, 0.44, 0.60))


def rgb(h):
    return Vector([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


class Malla:
    """Una malla que se arma sumando piezas simples; cada una con su casillero del atlas y su tinte."""

    def __init__(self, luces=None, ambiente=1.0):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.float_color.new('_COL')
        self.uv = self.bm.loops.layers.uv.new('UVMap')
        # Lámparas cálidas: (posición, intensidad, alcance). Sin lista, una luz de arriba y adelante.
        self.luces = luces if luces is not None else [((-3, -6, 8), 1.0, 14)]
        self.amb = ambiente

    def _luz(self, p, n, z0):
        l = NOCHE * (0.55 + 0.45 * max(0.0, n.z)) * self.amb
        for pos, fuerza, alcance in self.luces:
            d = Vector(pos) - p
            dist = d.length or 1e-6
            l = l + CALIDA * fuerza * max(0.0, n.dot(d / dist) * 0.75 + 0.25) / (1 + (dist / alcance) ** 2)
        return l * (0.72 + 0.28 * min(1.0, max(0.0, (p.z - z0) / 0.7)))

    def _terminar(self, geom, mat, tile, tinte, equipo, escala, luz, z0):
        verts = [e for e in geom if isinstance(e, bmesh.types.BMVert)]
        bmesh.ops.transform(self.bm, matrix=mat, verts=verts)
        caras = set()
        for v in verts:
            caras.update(v.link_faces)
        t = TILES.index(tile)
        tx, ty = t % 4, t // 4
        c = rgb(tinte)
        for f in caras:
            n = f.normal if f.normal.length else Vector((0, 0, 1))
            f.normal_update()
            n = f.normal
            eje = max(range(3), key=lambda i: abs(n[i]))
            a, b = [(1, 2), (0, 2), (0, 1)][eje]
            us = [l.vert.co[a] * escala for l in f.loops]
            vs = [l.vert.co[b] * escala for l in f.loops]
            u0, v0 = math.floor(min(us)), math.floor(min(vs))
            k = 1 / max(1.0, max(us) - u0, max(vs) - v0)
            for l, u, v in zip(f.loops, us, vs):
                fu, fv = (u - u0) * k, (v - v0) * k
                l[self.uv].uv = ((tx + 0.03 + 0.94 * fu) / 4, 1 - (ty + 0.03 + 0.94 * (1 - fv)) / 4)
                li = self._luz(l.vert.co, n, z0) if luz else Vector((1, 1, 1))
                l[self.col] = (li.x, li.y, li.z, 0.0) if equipo else (c.x * li.x, c.y * li.y, c.z * li.z, 1.0)
        return verts

    @staticmethod
    def _mat(pos, size, rot):
        return Matrix.Translation(Vector(pos)) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4() @ Matrix.Diagonal((*size, 1))

    def caja(self, pos, size, tile='liso', tinte=BLANCO, rot=(0, 0, 0), equipo=False, bisel=0.0, escala=0.5, luz=True, z0=0.0):
        g = bmesh.ops.create_cube(self.bm, size=1)['verts']
        if bisel > 0:
            bmesh.ops.transform(self.bm, matrix=Matrix.Diagonal((*size, 1)), verts=g)
            ar = set()
            for v in g:
                ar.update(v.link_edges)
            r = bmesh.ops.bevel(self.bm, geom=list(ar), offset=bisel, segments=1, affect='EDGES')
            g = list({v for f in r['faces'] for v in f.verts} | set(v for v in g if v.is_valid))
            size = (1, 1, 1)
        self._terminar(g, self._mat(pos, size, rot), tile, tinte, equipo, escala, luz, z0)

    def cil(self, pos, r, alto, tile='liso', tinte=BLANCO, rot=(0, 0, 0), lados=10, r2=None, equipo=False, escala=0.5, luz=True, z0=0.0):
        g = bmesh.ops.create_cone(self.bm, cap_ends=True, segments=lados, radius1=r, radius2=r if r2 is None else r2, depth=alto)['verts']
        self._terminar(g, self._mat(pos, (1, 1, 1), rot), tile, tinte, equipo, escala, luz, z0)

    def bola(self, pos, size, tile='liso', tinte=BLANCO, rot=(0, 0, 0), sub=2, equipo=False, escala=0.5, luz=True, z0=0.0):
        g = bmesh.ops.create_icosphere(self.bm, subdivisions=sub, radius=0.5)['verts']
        self._terminar(g, self._mat(pos, size if isinstance(size, tuple) else (size, size, size), rot), tile, tinte, equipo, escala, luz, z0)

    def piso(self, r0, r1, tile, tinte=BLANCO, celda=4.0, z=0.0):
        """Un anillo de baldosas: cada una repite el casillero entero, así la textura no se estira."""
        n = int(r1 // celda) + 1
        for i in range(-n, n):
            for j in range(-n, n):
                cx, cy = (i + 0.5) * celda, (j + 0.5) * celda
                d = math.hypot(cx, cy)
                if d > r1 + celda * 0.2 or d < r0 - celda * 0.5:
                    continue
                g = bmesh.ops.create_grid(self.bm, x_segments=1, y_segments=1, size=celda / 2)['verts']
                self._terminar(g, Matrix.Translation((cx, cy, z)), tile, tinte, False, 1 / celda, True, -9)

    def disco(self, pos, r, tile, tinte=BLANCO, r0=0.0, lados=24, escala=0.25, luz=True, equipo=False):
        """Un disco o un anillo plano, mirando hacia arriba."""
        vs = []
        for k in range(lados):
            a = math.tau * k / lados
            vs.append((self.bm.verts.new((math.cos(a) * r0, math.sin(a) * r0, 0)) if r0 > 0 else None, self.bm.verts.new((math.cos(a) * r, math.sin(a) * r, 0))))
        centro = self.bm.verts.new((0, 0, 0)) if r0 <= 0 else None
        for k in range(lados):
            a, b = vs[k], vs[(k + 1) % lados]
            self.bm.faces.new((centro, a[1], b[1]) if centro else (a[0], a[1], b[1], b[0]))
        g = [v for par in vs for v in par if v] + ([centro] if centro else [])
        self._terminar(g, Matrix.Translation(Vector(pos)), tile, tinte, equipo, escala, luz, -9)

    def objeto(self, nombre):
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces[:])
        me = bpy.data.meshes.new(nombre)
        self.bm.to_mesh(me)
        self.bm.free()
        ob = bpy.data.objects.new(nombre, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob


def pieza(nombre, hacer, **kw):
    m = Malla(**kw)
    hacer(m)
    return m.objeto(nombre)


# --- El muñeco: seis piezas que el juego gira por su articulación, más pelo, gorro, accesorio y cara ---
CAB = 1.42

# El muñeco se ve desde cualquier lado: lleva luz pareja, de frente y de atrás.
CLARO = dict(luces=[((-3, -6, 8), 0.8, 14), ((3, 6, 7), 0.6, 14)], ambiente=1.35)

def munieco():
    pieza('cuerpo', **CLARO, hacer=lambda m: (m.caja((0, 0, 0.82), (0.62, 0.4, 0.62), 'gris', equipo=True, bisel=0.09), m.caja((0, 0, 0.55), (0.56, 0.38, 0.14), 'oscura', CARBON, bisel=0.04)))
    pieza('cabeza', **CLARO, hacer=lambda m: (m.bola((0, 0, CAB), (0.74, 0.7, 0.7), 'gris', equipo=True, sub=3), m.cil((0, 0, 1.1), 0.12, 0.1, 'gris', equipo=True, lados=8)))
    for lado, x in (('i', -0.4), ('d', 0.4)):
        pieza(f'brazo_{lado}', **CLARO, hacer=lambda m: (m.caja((x, 0, 0.84), (0.17, 0.2, 0.46), 'gris', equipo=True, bisel=0.06), m.bola((x, 0, 0.58), 0.22, 'gris', equipo=True, sub=1)))
        pieza(f'pierna_{lado}', **CLARO, hacer=lambda m: (m.caja((x * 0.42, 0, 0.3), (0.22, 0.26, 0.5), 'gris', equipo=True, bisel=0.06), m.caja((x * 0.42, -0.06, 0.07), (0.25, 0.4, 0.14), 'oscura', CARBON, bisel=0.04)))
    # La cara: un parche curvo delante de la cabeza. Su UV va de 0 a 1 y el juego le pone la textura de cada uno.
    m = Malla()
    n = 8
    for i in range(n):
        for j in range(n):
            q = []
            for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)):
                u, v = a / n, b / n
                x, z = (u - 0.5) * 0.62, (v - 0.5) * 0.56
                y = -math.sqrt(max(0.0, 0.385 ** 2 - x * x * 0.9 - z * z)) * 0.95
                q.append((m.bm.verts.new((x, y, CAB + z - 0.04)), u, v))
            f = m.bm.faces.new([p[0] for p in q])
            for l, p in zip(f.loops, q):
                l[m.uv].uv = (p[1], p[2])
                l[m.col] = (1, 1, 1, 1)
    m.objeto('cara')

    def casco(m, tinte, bajo=0.0, tile='tela'):
        m.bola((0, 0.11, CAB + 0.13), (0.82, 0.76, 0.62 + bajo), tile, tinte, sub=3)

    pelos = {
        'flequillo': lambda m: (casco(m, MARRON), m.caja((0, -0.27, CAB + 0.3), (0.58, 0.16, 0.13), 'tela', MARRON, rot=(-14, 0, 0), bisel=0.05)),
        'rulos': lambda m: [m.bola((math.cos(a) * 0.27 * r, math.sin(a) * 0.27 * r + 0.03, CAB + 0.24 + (1 - r) * 0.16), 0.3, 'tela', '2a1c14', sub=1) for a, r in [(k * 1.05, 1.0) for k in range(6)] + [(0.5, 0.0), (2.6, 0.45), (4.7, 0.45)]],
        'colita': lambda m: (casco(m, '8a4b22'), m.bola((0, 0.42, CAB + 0.12), (0.2, 0.3, 0.46), 'tela', '8a4b22', rot=(35, 0, 0), sub=1), m.cil((0, 0.34, CAB + 0.22), 0.07, 0.08, 'liso', CINTA, rot=(60, 0, 0), lados=6)),
        'cresta': lambda m: [m.caja((0, -0.26 + k * 0.13, CAB + 0.36 + math.sin(k * 0.7) * 0.07), (0.1, 0.16, 0.26), 'tela', ROJO, rot=(-20 + k * 9, 0, 0), bisel=0.03) for k in range(5)],
        'rodete': lambda m: (casco(m, NEGRO), m.bola((0, 0.06, CAB + 0.46), 0.3, 'tela', NEGRO, sub=1), m.cil((0, 0.06, CAB + 0.36), 0.14, 0.04, 'liso', ROJO, lados=8)),
        'afro': lambda m: m.bola((0, 0.2, CAB + 0.24), (1.12, 1.0, 0.92), 'tela', '3a2416', sub=3),
        'largo': lambda m: (casco(m, 'd9b25a'), m.caja((0, 0.3, CAB - 0.2), (0.66, 0.16, 0.62), 'tela', 'd9b25a', bisel=0.06), m.caja((0, -0.27, CAB + 0.31), (0.56, 0.12, 0.1), 'tela', 'd9b25a', bisel=0.03)),
    }
    T = CAB + 0.33
    gorros = {
        'papel': lambda m: (m.cil((0, 0, T + 0.13), 0.34, 0.3, 'hueso', lados=4, r2=0.02, rot=(0, 0, 45)), m.caja((0, 0, T - 0.01), (0.56, 0.5, 0.06), 'hueso', bisel=0.02)),
        'boina': lambda m: (m.bola((0.05, 0, T + 0.02), (0.78, 0.74, 0.2), 'tela', ROJO, rot=(0, 8, 0), sub=2), m.cil((0.05, 0, T + 0.13), 0.025, 0.07, 'tela', ROJO, lados=5)),
        'visera': lambda m: (m.bola((0, 0.02, T - 0.1), (0.76, 0.74, 0.5), 'tela', CINTA), m.caja((0, -0.42, T - 0.08), (0.5, 0.3, 0.04), 'tela', CARBON, rot=(-8, 0, 0), bisel=0.015)),
        'lana': lambda m: (m.bola((0, 0.02, T - 0.1), (0.8, 0.78, 0.62), 'tela', AZUL), m.cil((0, 0.02, T - 0.16), 0.4, 0.1, 'tela', HUESO, lados=12), m.bola((0, 0.02, T + 0.24), 0.18, 'tela', HUESO, sub=1)),
        'pato': lambda m: (m.bola((0, 0, T + 0.1), (0.5, 0.56, 0.44), 'liso', 'f4c430'), m.bola((0, -0.2, T + 0.3), 0.3, 'liso', 'f4c430', sub=1), m.caja((0, -0.38, T + 0.27), (0.16, 0.16, 0.06), 'liso', 'f07a1a', bisel=0.02), m.bola((0.09, -0.32, T + 0.36), 0.05, 'liso', NEGRO, sub=1), m.bola((-0.09, -0.32, T + 0.36), 0.05, 'liso', NEGRO, sub=1)),
        'galera': lambda m: (m.cil((0, 0, T + 0.01), 0.42, 0.04, 'tela', NEGRO, lados=14), m.cil((0, 0, T + 0.24), 0.27, 0.44, 'tela', NEGRO, lados=14, r2=0.29), m.cil((0, 0, T + 0.08), 0.285, 0.08, 'liso', CINTA, lados=14)),
        'sapo': lambda m: (m.bola((0, 0.02, T - 0.06), (0.82, 0.8, 0.52), 'liso', '58b04c'), m.bola((0, -0.3, T - 0.08), (0.62, 0.36, 0.2), 'liso', '6cc45c'), m.caja((0, -0.47, T - 0.09), (0.4, 0.03, 0.03), 'liso', '1f5a2a', luz=False),
                           *[(m.bola((x, -0.16, T + 0.24), 0.26, 'liso', '6cc45c', sub=1), m.bola((x, -0.27, T + 0.26), 0.15, 'liso', BLANCO, sub=1, luz=False), m.bola((x, -0.335, T + 0.26), 0.075, 'liso', NEGRO, sub=1, luz=False)) for x in (-0.2, 0.2)]),
        'corona': lambda m: [m.cil((0, 0, T + 0.02), 0.3, 0.12, 'oro', lados=12)] + [m.cil((math.cos(k * math.tau / 6) * 0.27, math.sin(k * math.tau / 6) * 0.27, T + 0.16), 0.07, 0.2, 'oro', lados=4, r2=0.0) for k in range(6)],
    }
    extras = {
        'panuelo': lambda m: (m.cil((0, 0, 1.12), 0.24, 0.1, 'liso', ROJO, lados=10, r2=0.2), m.cil((0, -0.2, 1.0), 0.16, 0.24, 'liso', ROJO, lados=3, r2=0.0, rot=(180, 0, 30))),
        'mono': lambda m: (m.cil((-0.11, -0.2, 1.06), 0.1, 0.14, 'liso', CINTA, lados=3, r2=0.02, rot=(0, 90, 0)), m.cil((0.11, -0.2, 1.06), 0.1, 0.14, 'liso', CINTA, lados=3, r2=0.02, rot=(0, -90, 0)), m.bola((0, -0.21, 1.06), 0.08, 'liso', CINTA, sub=1)),
        'escarapela': lambda m: (m.cil((0.14, -0.21, 0.94), 0.12, 0.03, 'liso', '8fc4ea', rot=(90, 0, 0), lados=10), m.cil((0.14, -0.225, 0.94), 0.07, 0.03, 'liso', BLANCO, rot=(90, 0, 0), lados=10), m.caja((0.11, -0.21, 0.8), (0.04, 0.02, 0.16), 'liso', '8fc4ea', rot=(0, 12, 0)), m.caja((0.17, -0.21, 0.8), (0.04, 0.02, 0.16), 'liso', BLANCO, rot=(0, -12, 0))),
        'delantal': lambda m: (m.caja((0, -0.205, 0.76), (0.48, 0.03, 0.56), 'tela', HUESO, bisel=0.012), m.caja((0, -0.225, 0.7), (0.24, 0.02, 0.16), 'tela', 'd8d2c6'), m.cil((0, 0, 1.08), 0.25, 0.04, 'tela', HUESO, lados=10)),
        'salvavidas': lambda m: [m.caja((math.cos((k + 0.5) * math.tau / 12) * 0.46, math.sin((k + 0.5) * math.tau / 12) * 0.4, 0.68), (0.27, 0.2, 0.22), 'liso', ROJO if k % 3 == 0 else HUESO, rot=(0, 0, math.degrees((k + 0.5) * math.tau / 12) + 90), bisel=0.05) for k in range(12)],
        'capa': lambda m: (m.caja((0, 0.24, 0.72), (0.66, 0.05, 0.78), 'tela', CINTA, rot=(-9, 0, 0), bisel=0.02), m.cil((0, 0, 1.11), 0.26, 0.07, 'tela', CINTA, lados=10)),
    }
    for grupo, lista in (('pelo', pelos), ('gorro', gorros), ('extra', extras)):
        for nombre, hacer in lista.items():
            pieza(f'{grupo}_{nombre}', hacer, **CLARO)


# --- Cosas sueltas que el juego mueve ---
def cosas():
    pieza('lata', **CLARO, hacer=lambda m: (m.cil((0, 0, 0.3), 0.26, 0.6, 'lata', lados=10), m.cil((0, 0, 0.6), 0.27, 0.03, 'lata', 'b9c0c4', lados=10), m.cil((0, 0, 0.0), 0.27, 0.03, 'lata', 'b9c0c4', lados=10)))
    pieza('lata_oro', **CLARO, hacer=lambda m: (m.cil((0, 0, 0.3), 0.26, 0.6, 'oro', lados=10), m.cil((0, 0, 0.6), 0.27, 0.03, 'oro', 'fff0b0', lados=10), m.cil((0, 0, 0.0), 0.27, 0.03, 'oro', 'fff0b0', lados=10)))
    pieza('pelota', lambda m: m.bola((0, 0, 0), 0.3, 'tela', equipo=True, sub=1))
    pieza('ficha', lambda m: (m.cil((0, 0, 0), 0.3, 0.07, 'oro', lados=12), m.cil((0, 0, 0), 0.2, 0.09, 'oro', 'fff0b0', lados=12)))
    pieza('sombra', lambda m: m.disco((0, 0, 0), 0.5, 'liso', '000000', lados=12, luz=False))
    pieza('mira', lambda m: (m.disco((0, 0, 0), 0.36, 'liso', r0=0.22, lados=16, luz=False, equipo=True), m.disco((0, 0, 0), 0.07, 'liso', lados=8, luz=False, equipo=True)))
    # Martillo
    pieza('torre', lambda m: (m.caja((0, 0, 0.15), (1.3, 1.3, 0.3), 'cruda', bisel=0.05), m.caja((0, 0.1, 3.3), (0.5, 0.16, 6.0), 'hueso'), m.caja((0, 0.02, 3.3), (0.16, 0.06, 5.6), 'oscura', CARBON),
                               m.caja((0, 0.1, 6.5), (0.9, 0.2, 0.5), 'gris', equipo=True, bisel=0.05), m.cil((0, -0.08, 6.5), 0.3, 0.14, 'oro', rot=(90, 0, 0), lados=12), m.caja((0, -0.3, 0.42), (0.7, 0.5, 0.2), 'afiche', bisel=0.04)))
    pieza('pesa', lambda m: m.caja((0, 0, 0), (0.34, 0.14, 0.24), 'oro', bisel=0.04))
    pieza('maza', lambda m: (m.cil((0, 0, 0.55), 0.05, 1.1, 'cruda', lados=6), m.cil((0, 0, 1.1), 0.2, 0.5, 'oscura', rot=(90, 0, 0), lados=8)))
    # Chocadores
    pieza('auto', lambda m: (m.caja((0, 0, 0.34), (1.3, 1.5, 0.42), 'gris', equipo=True, bisel=0.14), m.caja((0, 0, 0.16), (1.5, 1.7, 0.2), 'oscura', CARBON, bisel=0.08), m.caja((0, -0.62, 0.42), (0.9, 0.2, 0.2), 'hueso', bisel=0.05),
                              m.cil((0, 0.55, 1.2), 0.03, 1.5, 'lata', lados=5), m.bola((0, 0.55, 1.95), 0.12, 'liso', 'ffd58a', sub=1, luz=False), m.caja((0, 0.36, 0.66), (0.8, 0.14, 0.36), 'oscura', CARBON, bisel=0.04)))
    for k, (a, b) in enumerate(((0, 4.8), (4.8, 6.2), (6.2, 7.6), (7.6, 9.0))):
        pieza(f'pista_{k}', lambda m: (m.disco((0, 0, 0.3), b, 'hueso' if k % 2 == 0 else 'gris', BLANCO if k % 2 == 0 else CINTA, r0=a, lados=32, escala=0.2), m.cil((0, 0, 0.14), b, 0.3, 'oscura', lados=32) if k == 0 else None), luces=[((0, 0, 9), 1.2, 16)])
    pieza('charco', lambda m: (m.disco((0, 0, 0), 1.7, 'liso', 'bfe6ff', lados=18, luz=False), m.disco((0.2, 0.15, 0.02), 1.2, 'liso', 'e6f6ff', lados=14, luz=False),
                                [m.bola((math.cos(k * 2.4) * (0.5 + 0.22 * k % 1.1), math.sin(k * 2.4) * (0.5 + 0.22 * k % 1.1), 0.08), 0.42 - 0.04 * (k % 4), 'liso', BLANCO, sub=1, luz=False) for k in range(7)]))
    # Patos
    def pato(tile, cuerpo, pico):
        return lambda m: (m.bola((0, 0, 0.2), (0.62, 0.8, 0.46), tile, cuerpo, sub=3), m.bola((0, -0.26, 0.5), 0.36, tile, cuerpo, sub=2), m.caja((0, -0.48, 0.47), (0.18, 0.18, 0.07), 'liso', pico, bisel=0.02),
                          m.bola((0.1, -0.4, 0.57), 0.07, 'liso', BLANCO, sub=1), m.bola((-0.1, -0.4, 0.57), 0.07, 'liso', BLANCO, sub=1), m.bola((0.1, -0.43, 0.57), 0.04, 'liso', NEGRO, sub=1), m.bola((-0.1, -0.43, 0.57), 0.04, 'liso', NEGRO, sub=1),
                          m.cil((0, 0.36, 0.3), 0.12, 0.2, tile, cuerpo, lados=4, r2=0.0, rot=(-60, 0, 0)))
    pieza('pato', pato('liso', BLANCO, 'f07a1a'), **CLARO)
    pieza('pato_oro', pato('liso', 'ffc21f', 'f07a1a'), **CLARO)
    pieza('pato_negro', pato('liso', '34303f', 'e0483a'), **CLARO)
    pieza('cana', lambda m: (m.cil((0, 0, 1.3), 0.045, 2.6, 'cruda', lados=6), m.cil((0, 0, 0.25), 0.07, 0.5, 'gris', equipo=True, lados=6)))
    pieza('anzuelo', lambda m: (m.cil((0, 0, 1.1), 0.012, 2.2, 'liso', HUESO, lados=4, luz=False), m.cil((0, 0, 0), 0.1, 0.06, 'gris', equipo=True, rot=(90, 0, 0), lados=8, luz=False)))
    pieza('nota', lambda m: (m.bola((0, 0, 0), (0.3, 0.1, 0.22), 'liso', HUESO, sub=1, luz=False), m.caja((0.13, 0, 0.3), (0.04, 0.04, 0.6), 'liso', HUESO, luz=False)))
    # Sillas
    pieza('silla', lambda m: [m.caja((0, 0, 0.5), (0.6, 0.6, 0.08), 'hueso', bisel=0.02), m.caja((0, 0.27, 0.95), (0.6, 0.07, 0.5), 'hueso', bisel=0.02)] + [m.caja((x, y, 0.25), (0.07, 0.07, 0.5), 'cruda') for x in (-0.25, 0.25) for y in (-0.25, 0.25)])
    # Sortija
    pieza('caballo', lambda m: [m.caja((0, 0, 0.95), (0.4, 1.0, 0.44), 'hueso', bisel=0.1), m.caja((0, -0.52, 1.36), (0.26, 0.3, 0.62), 'hueso', rot=(28, 0, 0), bisel=0.07), m.caja((0, -0.78, 1.56), (0.24, 0.46, 0.24), 'hueso', rot=(20, 0, 0), bisel=0.06),
                                 m.caja((0, 0.02, 1.2), (0.44, 0.5, 0.1), 'gris', equipo=True, bisel=0.03), m.caja((0, -0.42, 1.52), (0.08, 0.34, 0.5), 'tela', CINTA, rot=(28, 0, 0)), m.cil((0, 0.56, 1.0), 0.07, 0.5, 'tela', CINTA, rot=(-50, 0, 0), lados=5, r2=0.02),
                                 m.cil((0, 0, 1.6), 0.04, 3.2, 'oro', lados=6)] + [m.caja((x, y, 0.5), (0.1, 0.12, 0.56), 'hueso', rot=(r, 0, 0), bisel=0.03) for x in (-0.13, 0.13) for y, r in ((-0.36, -18), (0.36, 18))])
    pieza('brazo', lambda m: (m.caja((0, -0.7, 0), (0.1, 1.4, 0.1), 'cruda'), m.caja((0, -1.44, -0.12), (0.16, 0.2, 0.3), 'oscura', bisel=0.04), m.disco((0, -1.44, -0.4), 0.16, 'oro', r0=0.09, lados=10)))
    # El pregonero: conduce la noche. El cuerpo y la cabeza van aparte porque la cabeza se da vuelta primero.
    def panza(m):
        m.bola((0, 0, 1.0), (1.06, 0.9, 1.15), 'liso', ROJO, sub=3)
        m.caja((0, 0, 0.62), (0.94, 0.8, 0.5), 'liso', ROJO, bisel=0.16)
        m.caja((0, -0.44, 0.98), (0.4, 0.1, 0.8), 'liso', HUESO, bisel=0.04)
        for z in (0.72, 0.98, 1.24):
            m.bola((0, -0.5, z), 0.09, 'oro', sub=1)
        m.cil((-0.13, -0.5, 1.5), 0.13, 0.2, 'liso', CINTA, lados=3, r2=0.02, rot=(0, 90, 0))
        m.cil((0.13, -0.5, 1.5), 0.13, 0.2, 'liso', CINTA, lados=3, r2=0.02, rot=(0, -90, 0))
        for x in (-0.24, 0.24):
            m.caja((x, 0, 0.25), (0.3, 0.32, 0.5), 'liso', '3a3050', bisel=0.06)
            m.caja((x, -0.08, 0.07), (0.32, 0.5, 0.14), 'liso', NEGRO, bisel=0.05)
    pieza('preg_cuerpo', panza, **CLARO)
    def cara(m):
        m.bola((0, 0, 2.02), (0.94, 0.88, 0.9), 'liso', PIEL, sub=3)
        for x in (-0.2, 0.2):
            m.bola((x, -0.39, 2.12), (0.2, 0.12, 0.26), 'liso', BLANCO, sub=2, luz=False)
            m.bola((x * 0.86, -0.445, 2.11), (0.1, 0.06, 0.13), 'liso', NEGRO, sub=1, luz=False)
            m.caja((x, -0.42, 2.31), (0.24, 0.06, 0.06), 'liso', MARRON, rot=(0, -12 if x > 0 else 12, 0), bisel=0.02)
            m.bola((x * 0.95, -0.44, 1.87), (0.36, 0.16, 0.16), 'liso', MARRON, rot=(0, 16 if x > 0 else -16, 0), sub=2)
            m.cil((x * 2.2, -0.42, 1.95), 0.05, 0.2, 'liso', MARRON, lados=5, r2=0.01, rot=(0, 40 if x > 0 else -40, 0))
        m.bola((0, -0.48, 1.99), 0.17, 'liso', 'e89a78', sub=2)
        m.cil((0, 0, 2.4), 0.66, 0.07, 'liso', NEGRO, lados=18)
        m.cil((0, 0, 2.8), 0.42, 0.8, 'liso', NEGRO, lados=18, r2=0.46)
        m.cil((0, 0, 2.51), 0.435, 0.17, 'liso', ROJO, lados=18)
    pieza('preg_cabeza', cara, **CLARO)
    pieza('preg_brazo', lambda m: (m.caja((0, 0, -0.32), (0.24, 0.26, 0.7), 'liso', ROJO, bisel=0.08), m.bola((0, 0, -0.74), 0.27, 'liso', HUESO, sub=1)), **CLARO)
    # Sapo
    def sapo(m):
        V = '58b04e'
        m.bola((0, 0, 0.36), (1.2, 1.0, 0.72), 'liso', V, sub=3)
        m.bola((0, -0.1, 0.78), (1.0, 0.86, 0.6), 'liso', V, sub=3)
        m.bola((0, -0.4, 0.66), (0.72, 0.34, 0.4), 'liso', '4a1420', sub=2, luz=False)
        m.bola((0, -0.5, 0.56), (0.4, 0.2, 0.12), 'liso', 'f07a86', sub=1, luz=False)
        for x in (-0.3, 0.3):
            m.bola((x, -0.16, 1.1), 0.34, 'liso', V, sub=2)
            m.bola((x, -0.29, 1.13), 0.22, 'liso', BLANCO, sub=1, luz=False)
            m.bola((x, -0.38, 1.13), 0.11, 'liso', NEGRO, sub=1, luz=False)
            m.bola((x * 1.9, -0.24, 0.16), (0.4, 0.6, 0.3), 'liso', '3f8a3a', sub=1)
        m.disco((0, 0, 0.03), 0.72, 'oro', lados=18)
    pieza('sapo', sapo, **CLARO)
    pieza('ficha_j', lambda m: (m.cil((0, 0, 0), 0.24, 0.09, 'liso', equipo=True, lados=14), m.cil((0, 0, 0), 0.15, 0.11, 'oro', 'fff0b0', lados=10)), **CLARO)
    # Cinchada
    pieza('soga', lambda m: (m.cil((0, 0, 0), 0.075, 22, 'tela', 'e8c48a', rot=(0, 90, 0), lados=6), [m.caja((0, -0.02, -0.26), (0.3, 0.05, 0.5), 'liso', ROJO), m.cil((0, 0, 0), 0.13, 0.26, 'liso', ROJO, rot=(0, 90, 0), lados=8)]), **CLARO)
    pieza('bombo', lambda m: (m.cil((0, 0, 0), 1.0, 0.8, 'roja', rot=(90, 0, 0), lados=20, escala=0.8), m.cil((0, 0, 0), 1.08, 0.1, 'liso', CINTA, rot=(90, 0, 0), lados=20), m.cil((0, -0.36, 0), 1.07, 0.1, 'liso', CINTA, rot=(90, 0, 0), lados=20),
                              m.cil((0, -0.41, 0), 0.95, 0.04, 'liso', HUESO, rot=(90, 0, 0), lados=20)), **CLARO)
    pieza('palillo', lambda m: (m.cil((0, 0, 0.4), 0.05, 0.8, 'cruda', lados=6), m.bola((0, 0, 0.84), 0.26, 'tela', HUESO, sub=1)), **CLARO)
    # Bomba de agua, globos y tortas
    def globo(tinte, equipo=False):
        return lambda m: (m.bola((0, 0, 0), (0.92, 0.92, 1.06), 'liso', tinte, sub=3, equipo=equipo), m.cil((0, 0, -0.56), 0.1, 0.12, 'liso', tinte, lados=8, r2=0.03, equipo=equipo),
                          m.bola((-0.2, -0.34, 0.24), (0.16, 0.08, 0.26), 'liso', BLANCO, rot=(0, 24, 0), sub=1, luz=False))
    pieza('bomba', globo('4fb4f0'), **CLARO)
    pieza('globo_j', globo(BLANCO, True), **CLARO)
    pieza('torta', lambda m: (m.cil((0, 0, 0.03), 0.42, 0.05, 'lata', lados=14), m.cil((0, 0, 0.13), 0.34, 0.18, 'liso', 'f3c27a', lados=14), m.bola((0, 0, 0.24), (0.68, 0.68, 0.3), 'liso', HUESO, sub=2), m.bola((0, 0, 0.42), 0.15, 'liso', ROJO, sub=1)), **CLARO)
    pieza('pato_am', pato('liso', 'ffd21f', 'f0701a'), **CLARO)
    # Premios
    pieza('p_herradura', lambda m: [m.caja((math.cos(a) * 0.3, 0, 0.42 + math.sin(a) * 0.3), (0.12, 0.08, 0.2), 'lata', rot=(0, -math.degrees(a), 0), bisel=0.02) for a in [math.radians(k) for k in range(-30, 211, 30)]])
    pieza('p_honda', lambda m: (m.cil((0, 0, 0.22), 0.05, 0.44, 'cruda', lados=6), m.cil((-0.14, 0, 0.58), 0.045, 0.4, 'cruda', rot=(0, -28, 0), lados=6), m.cil((0.14, 0, 0.58), 0.045, 0.4, 'cruda', rot=(0, 28, 0), lados=6), m.caja((0, 0.06, 0.76), (0.44, 0.03, 0.05), 'tela', CARBON)))
    pieza('p_trompo', lambda m: (m.cil((0, 0, 0.32), 0.3, 0.44, 'azul', lados=12, r2=0.02, rot=(180, 0, 0)), m.cil((0, 0, 0.6), 0.3, 0.12, 'liso', AZUL, lados=12, r2=0.2), m.cil((0, 0, 0.74), 0.05, 0.18, 'cruda', lados=6)))
    pieza('p_farol', lambda m: (m.cil((0, 0, 0.06), 0.22, 0.12, 'liso', ROJO, lados=8), m.cil((0, 0, 0.36), 0.16, 0.44, 'liso', 'ffd58a', lados=8, luz=False), m.cil((0, 0, 0.64), 0.22, 0.14, 'liso', ROJO, lados=8, r2=0.08), m.disco((0, 0, 0.82), 0.12, 'lata', r0=0.09, lados=8)))
    pieza('p_osito', lambda m: (m.bola((0, 0, 0.3), (0.5, 0.44, 0.56), 'tela', 'a8703c'), m.bola((0, 0, 0.72), 0.42, 'tela', 'a8703c'), m.bola((-0.16, 0, 0.94), 0.16, 'tela', 'a8703c', sub=1), m.bola((0.16, 0, 0.94), 0.16, 'tela', 'a8703c', sub=1),
                                 m.bola((0, -0.17, 0.68), 0.18, 'tela', 'e6c79a', sub=1), m.bola((0, -0.26, 0.7), 0.06, 'liso', NEGRO, sub=1), m.bola((-0.3, -0.05, 0.38), 0.18, 'tela', 'a8703c', sub=1), m.bola((0.3, -0.05, 0.38), 0.18, 'tela', 'a8703c', sub=1)))


def puesto(m, ancho=13.0, fondo=2.6, alto=4.6, lona='roja', frente=True):
    """Un puesto de feria: postes, fondo de tablas, techo de chapa y toldo."""
    x = ancho / 2
    for sx in (-x, x):
        for y in (0, fondo):
            m.caja((sx, y, alto / 2), (0.26, 0.26, alto), 'cruda', escala=0.4)
    m.caja((0, fondo + 0.1, alto / 2), (ancho, 0.12, alto), 'cruda', escala=0.22)
    m.caja((0, fondo / 2 - 0.2, alto + 0.25), (ancho + 0.8, fondo + 1.6, 0.12), 'chapa', rot=(-8, 0, 0), escala=0.2)
    paso = ancho / 9
    for k in range(9):
        m.caja((-x + paso * (k + 0.5), -0.75, alto - 0.28), (paso, 0.08, 0.9), lona, rot=(-24, 0, 0), escala=0.5)
        m.cil((-x + paso * (k + 0.5), -0.93, alto - 0.72), paso / 2, 0.06, lona, rot=(66, 0, 0), lados=8)
    if frente:
        m.caja((0, -0.6, 0.55), (ancho + 0.3, 0.7, 1.1), lona, escala=0.25)
        m.caja((0, -0.6, 1.14), (ancho + 0.6, 0.95, 0.1), 'cruda', escala=0.3)


def cerco(m, ancho, y, alto=1.5, paso=1.0):
    """Un cerquito de tablas pintadas, una y una, con la punta redonda."""
    n = int(ancho / paso)
    for k in range(n):
        x = -ancho / 2 + paso * (k + 0.5)
        m.caja((x, y, alto / 2), (paso * 0.86, 0.12, alto), 'liso', ROJO if k % 2 else HUESO)
        m.cil((x, y, alto), paso * 0.43, 0.12, 'liso', ROJO if k % 2 else HUESO, rot=(90, 0, 0), lados=10)


def sets():
    L = [((-4, -3, 4.2), 1.0, 7), ((0, -3, 4.2), 1.0, 7), ((4, -3, 4.2), 1.0, 7), ((0, 1, 3.8), 0.8, 6)]
    pieza('set_latas', lambda m: (puesto(m), m.caja((0, 1.7, 1.45), (12.6, 1.3, 0.12), 'cruda', escala=0.3), m.caja((0, 1.7, 0.72), (12.6, 0.2, 1.4), 'oscura', escala=0.3)), luces=L)
    pieza('set_premios', lambda m: (puesto(m, 7.0, 2.0, 4.0, 'azul'), [m.caja((0, 1.5, z), (6.6, 0.9, 0.1), 'cruda', escala=0.3) for z in (1.3, 2.2, 3.1)]), luces=[((0, -3, 4), 1.2, 7)])
    pieza('set_martillo', lambda m: (m.cil((0, 0.5, 0.1), 8.6, 0.2, 'cruda', lados=28, escala=0.2), m.caja((0, 3.2, 3.4), (15, 0.16, 6.8), 'afiche', escala=0.12), [m.caja((sx, 3.1, 3.6), (0.3, 0.3, 7.2), 'cruda', escala=0.4) for sx in (-7.5, 7.5)], m.caja((0, 3.1, 7.0), (15.6, 0.3, 0.4), 'roja', escala=0.5)),
          luces=[((-5, -4, 6), 1.1, 9), ((5, -4, 6), 1.1, 9), ((0, -2, 9), 0.8, 9)])
    pieza('set_chocadores', lambda m: [m.cil((0, 0, -0.6), 10.6, 1.0, 'oscura', CARBON, lados=32)] + [m.caja((math.cos(a) * 10.4, math.sin(a) * 10.4, 0.5), (0.3, 0.3, 2.0), 'cruda', escala=0.4) for a in [k * math.tau / 12 for k in range(12)]]
          + [m.caja((math.cos(a) * 10.4, math.sin(a) * 10.4, 1.3), (5.6, 0.16, 0.3), 'roja' if k % 2 else 'azul', rot=(0, 0, math.degrees(a) + 90), escala=0.4) for k, a in enumerate([(k + 0.5) * math.tau / 12 for k in range(12)]) if not 8 <= k <= 9], luces=[((0, 0, 8), 1.0, 14)])
    pieza('set_patos', lambda m: (m.cil((0, 0, 0.35), 6.0, 0.7, 'roja', lados=28, escala=0.4), m.disco((0, 0, 0.76), 6.0, 'cruda', r0=5.2, lados=28, escala=0.3), m.disco((0, 0, 0.715), 5.2, 'agua', lados=28, escala=0.11), m.cil((0, 0, 0.8), 1.5, 0.6, 'piedra', lados=14),
                                   m.cil((0, 0, 2.6), 0.12, 3.6, 'cruda', lados=6), m.cil((0, 0, 4.7), 2.4, 0.9, 'azul', lados=12, r2=0.1, escala=0.4)), luces=[((0, -4, 6), 1.2, 9), ((0, 0, 3.6), 0.9, 6)])
    pieza('set_sillas', lambda m: (m.cil((0, 0, 0.1), 8.2, 0.2, 'cruda', lados=28, escala=0.2), m.disco((0, 0, 0.21), 3.2, 'azul', lados=24, escala=0.3), m.caja((0, 0, 0.7), (1.0, 1.0, 1.0), 'oscura', bisel=0.06),
                                    m.cil((0.1, -0.15, 1.75), 0.75, 1.1, 'oro', lados=12, r2=0.1, rot=(125, 0, 0)), m.cil((0, 0, 1.24), 0.42, 0.06, 'liso', NEGRO, lados=14)), luces=[((0, -5, 6), 1.1, 10), ((0, 0, 4), 0.8, 8)])
    pieza('set_sortija', lambda m: (m.cil((0, 0, 0.12), 7.4, 0.24, 'piedra', lados=28, escala=0.25), m.caja((7.9, 0, 1.6), (0.9, 0.9, 3.2), 'afiche', bisel=0.06, escala=0.3), m.caja((7.9, 0, 3.4), (1.3, 1.3, 0.3), 'roja', bisel=0.05)), luces=[((0, -6, 6), 1.1, 11)])
    pieza('calesita', lambda m: [m.cil((0, 0, 0.42), 6.2, 0.3, 'hueso', lados=28, escala=0.2), m.cil((0, 0, 0.3), 6.3, 0.14, 'azul', lados=28), m.cil((0, 0, 2.6), 0.8, 4.2, 'roja', lados=12, escala=0.6), m.cil((0, 0, 5.5), 6.6, 1.7, 'roja', lados=28, r2=0.3, escala=0.35),
                                  m.cil((0, 0, 4.72), 6.62, 0.3, 'azul', lados=28, escala=0.6), m.bola((0, 0, 6.5), 0.5, 'oro', sub=1)], luces=[((0, -7, 5), 1.2, 10), ((0, 0, 3.5), 0.9, 7)])
    # --- Los puestos nuevos ---
    S = [((-6, -7, 7), 1.0, 11), ((6, -7, 7), 1.0, 11), ((0, 1, 6), 0.7, 9)]
    def cancha(m):
        m.caja((0, 0, 0.1), (21, 9.6, 0.2), 'oscura', CARBON)
        for k in range(8):
            m.caja((0, -4.2 + k * 1.2, 0.16), (20.6, 1.14, 0.16), 'liso', 'd99a55' if k % 2 else 'cd8a45')
        m.caja((8.2, 0, 0.25), (0.36, 9.4, 0.04), 'liso', HUESO, luz=False)
        for k in range(12):
            m.caja((8.65 if k % 2 else 8.35 + 0.6, -4.3 + k * 0.78, 0.25), (0.3, 0.39, 0.03), 'liso', ROJO)
        m.caja((-8.6, 0, 0.25), (0.12, 9.4, 0.04), 'liso', HUESO, luz=False)
        cerco(m, 20.4, 5.0, 1.5, 0.85)
    pieza('set_cigarrillo', cancha, luces=S)
    def mesa(m):
        # La tapa va dibujada aparte: acá están el mueble y el piso.
        m.cil((0, 0.5, 0.06), 9.0, 0.12, 'cruda', lados=28, escala=0.2)
        m.caja((0, 1.0, 1.7), (10.6, 6.8, 0.3), 'liso', 'a81f30', rot=(21, 0, 0), bisel=0.06)
        for x in (-4.9, 4.9):
            m.caja((x, 1.0, 1.95), (0.36, 6.9, 0.5), 'liso', CINTA, rot=(21, 0, 0), bisel=0.08)
            m.caja((x, -1.7, 0.4), (0.5, 0.5, 0.9), 'oro', bisel=0.06)
            m.caja((x, 3.6, 1.4), (0.5, 0.5, 2.8), 'oro', bisel=0.06)
        m.caja((0, 4.1, 3.4), (10.6, 0.36, 1.3), 'liso', CINTA, rot=(21, 0, 0), bisel=0.08)
        m.caja((0, -2.3, 0.85), (10.2, 0.3, 0.7), 'liso', CINTA, rot=(21, 0, 0), bisel=0.08)
    pieza('set_sapo', mesa, luces=[((-5, -7, 7), 1.0, 10), ((5, -7, 7), 1.0, 10), ((0, 0, 8), 0.8, 8)])
    def barro(m):
        m.caja((0, 0, 0.1), (24, 7.6, 0.2), 'liso', '6f9a4a')
        for k in range(12):
            m.caja((-11 + k * 2, 0, 0.12), (1.0, 7.5, 0.2), 'liso', '7fac55')
        for k in range(9):
            a = k * math.tau / 9
            m.disco((math.cos(a) * 0.9, math.sin(a) * 1.7, 0.245 + k * 0.001), 1.15 + 0.2 * (k % 3), 'liso', '6b3f22', lados=12)
        m.disco((0.2, -0.2, 0.262), 1.3, 'liso', '8a5530', lados=14)
        for x in (-3.4, 3.4):
            m.caja((x, 0, 0.25), (0.16, 6.4, 0.04), 'liso', HUESO, luz=False)
        m.caja((0, 3.0, 0.6), (4.6, 1.7, 1.0), 'azul', escala=0.3, bisel=0.05)
        cerco(m, 23.8, 4.2, 1.4, 0.85)
    pieza('set_cinchada', barro, luces=S)
    def ronda(m):
        m.cil((0, 0, 0.12), 8.4, 0.24, 'liso', ROJO, lados=32)
        m.disco((0, 0, 0.25), 8.1, 'liso', HUESO, lados=32, r0=7.5)
        m.disco((0, 0, 0.25), 7.5, 'liso', '3f8fd0', lados=32, r0=4.4)
        m.disco((0, 0, 0.25), 4.4, 'liso', '67b6ea', lados=32, r0=1.6)
        m.disco((0, 0, 0.25), 1.6, 'liso', HUESO, lados=20)
        # Un tanque de agua a rayas, con su canilla y sus globos listos.
        m.cil((0, 5.6, 2.0), 1.9, 3.6, 'azul', lados=18, escala=0.35)
        m.cil((0, 5.6, 4.1), 2.1, 0.9, 'liso', CINTA, lados=18, r2=0.2)
        for x in (-1.6, 1.6):
            m.cil((x, 5.6, 0.6), 0.14, 1.2, 'oscura', lados=6)
        for k, (x, c) in enumerate(((-4.6, ROJO), (-3.9, CINTA), (-4.3, '4fb4f0'), (4.6, VERDE), (3.9, '4fb4f0'), (4.2, ROJO))):
            m.bola((x, 5.4 + 0.3 * (k % 2), 0.7 + 0.5 * (k % 3 == 2)), 0.8, 'liso', c, sub=2)
    pieza('set_bomba', ronda, luces=S)
    pieza('podio', lambda m: (m.caja((0, 0, 0.8), (1.8, 1.8, 1.6), 'gris', CINTA, bisel=0.05, escala=0.4), m.caja((-1.9, 0, 0.55), (1.8, 1.8, 1.1), 'hueso', bisel=0.05, escala=0.4), m.caja((1.9, 0, 0.4), (1.8, 1.8, 0.8), 'hueso', bisel=0.05, escala=0.4)), luces=[((0, -4, 5), 1.3, 8)])
    pieza('ruleta_pie', lambda m: (m.caja((-1.3, 0.5, 2.4), (0.36, 0.36, 4.8), 'cruda', rot=(0, 9, 0), escala=0.4), m.caja((1.3, 0.5, 2.4), (0.36, 0.36, 4.8), 'cruda', rot=(0, -9, 0), escala=0.4), m.caja((0, 0.5, 0.2), (4.6, 1.6, 0.4), 'cruda', bisel=0.06),
                                    m.cil((0, 0.15, 7.45), 0.26, 0.6, 'gris', CINTA, lados=3, r2=0.0, rot=(180, 0, 0))), luces=[((0, -5, 6), 1.2, 9)])
    pieza('ruleta_aro', lambda m: (m.cil((0, 0.2, 0), 3.3, 0.3, 'cruda', rot=(90, 0, 0), lados=24, escala=0.3), m.cil((0, -0.06, 0), 0.4, 0.3, 'oro', rot=(90, 0, 0), lados=10)), luces=[((0, -5, 2), 1.2, 9)])


def plaza():
    # Una lámpara por poste, una en el medio y una sobre cada puesto: el suelo queda en charcos de luz.
    L = [((math.cos(a) * 15, math.sin(a) * 15, 6), 0.9, 12) for a in [k * math.tau / 8 for k in range(8)]] + [((0, 0, 9), 1.0, 16)]
    L += [((math.cos(k * math.tau / 10) * 33, math.sin(k * math.tau / 10) * 33, 7), 0.9, 11) for k in range(10)]
    # El barrio, del otro lado del cerco: casas bajas, el tanque de la escuela y la torre de la iglesia, con alguna ventana prendida.
    casas, ventanas = [], []
    for k in range(26):
        a = k * math.tau / 26 + 0.1
        casas.append((a, 60 + random.uniform(0, 5), random.uniform(5, 9), random.uniform(4, 8.5), k))
    tonos = ['8d7fd0', '7a6cc4', 'a08fe0', '6d62b8']
    def hacer(m):
        m.piso(11.5, 66, 'tierra', 'b3a6cf', celda=6.6)
        for a, r, w, h, k in casas:
            x, y, g, c = math.cos(a) * r, math.sin(a) * r, math.degrees(a) + 90, tonos[k % 4]
            m.caja((x, y, h / 2), (w, 5, h), 'liso', c, rot=(0, 0, g), luz=False)
            if k % 9 == 4:
                m.cil((x, y, h + 1.5), 0.8, 3.0, 'liso', c, lados=6, luz=False)
                m.bola((x, y, h + 4.0), (4.0, 4.0, 3.0), 'liso', tonos[(k + 1) % 4], sub=1, luz=False)
            elif k % 9 == 8:
                m.caja((x, y, h + 3), (2.6, 2.6, 6), 'liso', tonos[(k + 2) % 4], rot=(0, 0, g), luz=False)
                m.cil((x, y, h + 7.6), 2.2, 3.4, 'liso', '5d50a8', lados=4, r2=0.0, rot=(0, 0, g + 45), luz=False)
            elif k % 3:
                m.cil((x, y, h + 0.9), w * 0.62, 1.8, 'liso', '5d50a8', lados=4, r2=w * 0.2, rot=(0, 0, g + 45), luz=False)
            else:
                m.caja((x, y, h + 0.3), (w + 0.7, 5.6, 0.6), 'liso', '5d50a8', rot=(0, 0, g), luz=False)
        m.piso(0, 12, 'piedra', celda=4.0, z=0.02)
        for k in range(8):
            a = (k + 0.5) * math.tau / 8
            m.caja((math.cos(a) * 15, math.sin(a) * 15, 3.4), (0.3, 0.3, 6.8), 'cruda', escala=0.4)
            m.caja((math.cos(a) * 15, math.sin(a) * 15, 0.25), (0.7, 0.7, 0.5), 'piedra')
        for k in range(28):
            a = k * math.tau / 28
            if abs(math.sin((a + math.pi / 2) / 2)) < 0.12:
                continue
            m.caja((math.cos(a) * 51, math.sin(a) * 51, 0.9), (0.24, 0.24, 1.8), 'cruda', escala=0.4)
            m.caja((math.cos(a + math.pi / 28) * 51, math.sin(a + math.pi / 28) * 51, 1.1), (11.6, 0.1, 0.9), 'liso', HUESO, rot=(0, 0, math.degrees(a + math.pi / 28) + 90), escala=0.3)
        # Paraísos entre puesto y puesto.
        for k in range(10):
            a = (k + 0.5) * math.tau / 10
            x, y = math.cos(a) * 44, math.sin(a) * 44
            m.cil((x, y, 1.6), 0.4, 3.2, 'oscura', lados=6, r2=0.28)
            for dx, dy, dz, r in ((0, 0, 5.0, 5.2), (1.7, 0.6, 4.2, 3.4), (-1.6, -0.5, 4.4, 3.6)):
                m.bola((x + dx, y + dy, dz), (r, r, r * 0.82), 'liso', '6fb87a' if dx else '86cc84', sub=2)
        for x, y, s in ((-9, 9, 1.0), (-10.2, 8.2, 0.7), (9.5, 8.6, 0.9), (10.6, -7, 0.8), (-10, -8, 1.0)):
            m.caja((x, y, s * 0.5), (s, s, s), 'cruda', rot=(0, 0, random.uniform(0, 60)), bisel=0.04)
        for x, y in ((8.2, 9.8), (-11.3, -6.6)):
            m.cil((x, y, 0.6), 0.5, 1.2, 'oscura', lados=10)
            m.cil((x, y, 0.6), 0.56, 0.1, 'lata', lados=10)
    pieza('plaza', hacer, luces=L)

    def prendidas(m):
        for a, r, w, h, k in casas:
            for j in range(random.randint(1, 3)):
                off = (j - 1) * w * 0.27
                m.caja((math.cos(a) * (r - 2.55) - math.sin(a) * off, math.sin(a) * (r - 2.55) + math.cos(a) * off, random.uniform(2.2, max(2.6, h - 1.2))), (0.9, 0.1, 1.2), 'liso', rot=(0, 0, math.degrees(a) + 90), luz=False)
    pieza('ventanas', prendidas)

    # La vuelta al mundo, al fondo: la rueda gira entera y las luces las pone el juego.
    def vuelta(m):
        for r in (12.0, 10.6):
            for k in range(20):
                a0, a1 = k * math.tau / 20, (k + 1) * math.tau / 20
                p, q = Vector((math.cos(a0) * r, 0, math.sin(a0) * r)), Vector((math.cos(a1) * r, 0, math.sin(a1) * r))
                m.caja((p + q) / 2, ((q - p).length, 0.3, 0.3), 'liso', 'b9a6ff', rot=(0, -math.degrees(math.atan2(q.z - p.z, q.x - p.x)), 0), luz=False)
        for k in range(10):
            a = k * math.tau / 10
            m.caja((math.cos(a) * 6, 0, math.sin(a) * 6), (12, 0.2, 0.2), 'liso', '9484e6', rot=(0, -math.degrees(a), 0), luz=False)
            m.bola((math.cos(a) * 12.9, 0, math.sin(a) * 12.9), (2.0, 1.8, 1.7), 'liso', (ROJO, CINTA, HUESO, '6aa8e8', 'ff8fb0')[k % 5], sub=1, luz=False)
        m.cil((0, 0, 0), 1.0, 1.0, 'liso', CINTA, rot=(90, 0, 0), lados=10, luz=False)
    pieza('vuelta', vuelta)
    pieza('vuelta_pie', lambda m: [m.caja((s * 3.6, 0.9, 7.2), (0.6, 0.6, 15.6), 'liso', '7a6cc4', rot=(0, s * -27, 0), luz=False) for s in (-1, 1)])

    def cielo(m):
        cortes = [(-0.12, '7a3f78'), (0.03, '7a3f78'), (0.12, '5a3488'), (0.28, '3a2a80'), (0.55, '2a2468'), (1.0, '221f58')]
        lados = 24
        aros = []
        for h, c in cortes:
            r = math.sqrt(max(0.0, 1 - max(0.0, h) ** 2)) * 150
            aros.append(([m.bm.verts.new((math.cos(k * math.tau / lados) * r, math.sin(k * math.tau / lados) * r, h * 150)) for k in range(lados)], rgb(c)))
        for (a, ca), (b, cb) in zip(aros, aros[1:]):
            for k in range(lados):
                j = (k + 1) % lados
                f = m.bm.faces.new((a[k], b[k], b[j], a[j]))
                for l, c in zip(f.loops, (ca, cb, cb, ca)):
                    l[m.uv].uv = (0.5, 0.5)
                    l[m.col] = (c.x, c.y, c.z, 1.0)
    pieza('cielo', cielo)

    def banderines(m):
        colores = [CINTA, ROJO, AZUL, HUESO, VERDE]
        for k in range(8):
            if k == 5:
                continue  # ahí está la cámara
            a0, a1 = (k + 0.5) * math.tau / 8, (k + 1.5) * math.tau / 8
            p0, p1 = Vector((math.cos(a0) * 15, math.sin(a0) * 15, 6.4)), Vector((math.cos(a1) * 15, math.sin(a1) * 15, 6.4))
            for j in range(9):
                t = (j + 0.5) / 9
                p = p0.lerp(p1, t) - Vector((0, 0, math.sin(t * math.pi) * 1.1))
                m.cil(p - Vector((0, 0, 0.3)), 0.34, 0.03, 'tela', colores[(j + k) % 5], lados=3, rot=(90, 0, math.degrees(math.atan2(p1.y - p0.y, p1.x - p0.x)) + 0), luz=True)
    pieza('deco_banderines', banderines, luces=L)
    pieza('deco_cartel', lambda m: (m.caja((-5.2, -50, 3.5), (0.4, 0.4, 7), 'cruda', escala=0.4), m.caja((5.2, -50, 3.5), (0.4, 0.4, 7), 'cruda', escala=0.4), m.caja((0, -50, 6.6), (11.6, 0.3, 2.2), 'hueso', escala=0.2), m.caja((0, -50, 5.4), (11.6, 0.34, 0.3), 'gris', CINTA)), luces=[((0, -44, 7), 1.3, 10)])
    def globos(m):
        cs = [ROJO, CINTA, AZUL, VERDE, HUESO]
        for k in range(8):
            a = (k + 0.5) * math.tau / 8
            for j in range(3):
                x, y, z = math.cos(a) * 15 + random.uniform(-0.6, 0.6), math.sin(a) * 15 + random.uniform(-0.6, 0.6), 4.2 + j * 0.55
                m.bola((x, y, z), (0.6, 0.6, 0.74), 'liso', cs[(k + j) % 5], sub=1)
                m.cil((x, y, z - 0.9), 0.012, 1.1, 'liso', HUESO, lados=3)
    pieza('deco_globos', globos, luces=L)
    def faroles(m):
        for k in range(6):
            for sx in (-6.5, 6.5):
                y = -20 - k * 4
                m.cil((sx, y, 1.5), 0.08, 3.0, 'oscura', lados=6)
                m.cil((sx, y, 3.2), 0.24, 0.5, 'liso', 'ffd58a', lados=6, luz=False)
                m.cil((sx, y, 3.56), 0.3, 0.2, 'liso', ROJO, lados=6, r2=0.08)
    pieza('deco_faroles', faroles, luces=L)


bpy.ops.wm.read_factory_settings(use_empty=True)
munieco()
cosas()
sets()
plaza()
tris = sum(len(o.data.polygons) for o in bpy.data.objects)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_vertex_color='NONE', export_attributes=True, export_materials='NONE', export_texcoords=True,
                          export_normals=False, export_yup=True, export_apply=True)
print(f'kermes: {len(bpy.data.objects)} piezas, {tris} triángulos')
for o in bpy.data.objects:
    print(f'  {o.name}: {len(o.data.polygons)}')
