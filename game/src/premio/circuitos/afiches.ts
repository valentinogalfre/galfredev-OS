import { azar, cerros } from '../obra';
import type { Afiche } from '../mundo';
import type { Circuito } from './trazados';

/** Un cerro entre dos rumbos, para el perfil del fondo. */
const cresta = (a: number, f: number, s: number): number => { const x = (a / 6.2832) * f; const i = Math.floor(x), k = x - i, n = Math.round(f), g = (j: number) => azar(((j % n) + n) % n, s); return g(i) + (g(i + 1) - g(i)) * k; };
const loma = (a: number, f: number, s: number): number => { const n = Math.round(f), x = (a / 6.2832) * n, i = Math.floor(x), k = x - i, t = k * k * (3 - 2 * k), g = (j: number) => azar(((j % n) + n) % n, s); return g(i) + (g(i + 1) - g(i)) * t; };

/** De día, el río marrón que acá es verde agua, los jacarandás en flor y el humo de los choripanes. */
const costanera: Afiche = {
  tintas: { sol: [-0.55, 0.62, -0.42], luz: [1.06, 1.02, 0.94], medio: [0.84, 0.82, 0.92], sombra: [0.56, 0.52, 0.78], niebla: 'e9efd2', cerca: 120, lejos: 620, tapa: 0.9 },
  cielo: [[0.035, 'fff1cd'], [0.09, 'e9efd2'], [0.17, 'bfe0cf'], [0.28, '8fcfca'], [0.43, '5fb6bd'], [0.62, '3f9cad'], [1, '2f8499']],
  astro: { rumbo: -2.2, alto: 0.34, radio: 0.09, color: 'fff6dc', aros: [[0.27, 'c9e6cf'], [0.2, 'dfeecf'], [0.14, 'f6efc9']] },
  fondo: [
    { lejos: 1300, color: 'a8d3c8', perfil: (a) => (Math.cos(a) > -0.2 ? 20 + Math.floor(cresta(a, 48, 3) * 5) * 22 * Math.max(0, Math.cos(a) + 0.3) : 4) },
    { lejos: 1100, color: '86bdb9', perfil: (a) => (Math.cos(a) > 0 ? 8 + Math.floor(azar(Math.floor((a / 6.2832) * 96), 9) * 5) * 17 * Math.max(0, Math.cos(a) + 0.1) : 2) },
  ],
  suelo: ['a9bf5a', '9ab550', 'bccb6b', '8dab4c'],
  empinado: '8f9c56',
  // Al sur está el río: la costa corre pegada a la recta de largada.
  relieve: (_x, z, d) => { const m = z + 127; return m < -22 ? -7 : -0.6 + Math.max(0, cerros(_x / 90, z / 90) - 0.42) * 16 * Math.min(1, d / 80); },
  ruta: { asfalto: ['5d6079', '575a73'], linea: 'f1ede6', borde: 'f1ede6', banquina: 'e0b78f', piano: ['c8372d', 'f1ede6'], baranda: 'd9d4c8' },
  sombraSuelo: '6a8250',
  empuje: 'ffd257',
  carteles: ['CHORIPÁN COMPLETO', 'PASO A NIVEL', 'GOMERÍA EL TANO', 'BONDIOLA AL PAN', 'SE ALQUILAN BICIS', 'PESCA Y CARNADA', 'NO TIRAR PIEDRAS', 'HAY GARRAPIÑADAS'],
  adornar(m) {
    const { obra, ruta } = m, M = ruta.muro, L = ruta.largo;
    // El río, en tres franjas, con sus reflejos.
    for (const [z0, z1, c] of [[-46, -26, '4fb0ae'], [-110, -46, '3d9da2'], [-900, -110, '338c96']] as const) for (let x = -900; x < 1200; x += 300) obra.cara([[x, -1.9, z1], [x + 300, -1.9, z1], [x + 300, -1.9, z0], [x, -1.9, z0]], [parseInt(c.slice(0, 2), 16) / 255, parseInt(c.slice(2, 4), 16) / 255, parseInt(c.slice(4), 16) / 255], true);
    for (let i = 0; i < 70; i++) { const x = -260 + azar(i, 1) * 760, z = -34 - azar(i, 2) * azar(i, 3) * 260, l = 3 + azar(i, 4) * 12, w = 0.25 + azar(i, 5) * 0.5; obra.cara([[x, -1.8, z + w], [x + l, -1.8, z + w * 0.3], [x + l * 0.8, -1.8, z - w], [x - l * 0.2, -1.8, z - w * 0.4]], [0.86, 0.95, 0.88], true); }
    // El murallón de la recta y sus faroles.
    for (let s = L * 0.96; s < L * 1.17; s += 4) m.alCostado('baranda', s, M + 3.4, Math.PI / 2, 1, true);
    for (let s = L * 0.962; s < L * 1.165; s += 32) m.alCostado('farol', s, M + 2.4, 0, 1, true);
    for (let i = 0; i < 5; i++) m.obra.poner(m.modelo('bote'), -120 + i * 120, -1.9, -58 - azar(i, 8) * 70, azar(i, 9) * 6, 1.3);
    // Los jacarandás en dos hileras por el bulevar, y su alfombra.
    for (let s = L * 0.3; s < L * 0.93; s += 21) for (const l of [-1, 1]) {
      const d = l * (M + 6.5 + azar(s, l) * 3), p = m.en(s, d);
      if (m.distancia(p[0], p[2]) < M + 4) continue;
      m.suelto('jacaranda', p[0], p[2], s, 0.9 + azar(s, 4) * 0.35);
      m.suelto('petalos', p[0] + 1, p[2] + 1, s, 1.2, -0.1);
    }
    for (let s = L * 0.965; s < L * 1.17; s += 26) m.alCostado('palmera', s, -(M + 6 + azar(s, 2) * 4), s, 1.05);
    for (const s of [0.012, 0.085, 0.125, 0.45, 0.7]) {
      const p = m.en(s * L, -(M + 5.5));
      m.alCostado('carrito', s * L, -(M + 5.5), -Math.PI / 2, 1.1);
      m.puntos.push({ que: 'humo', x: p[0], y: m.piso(p[0], p[2]) + 3.4, z: p[2], giro: 0 });
      for (let k = 0; k < 3; k++) m.alCostado('sombrilla', s * L + 6 + k * 4.6, -(M + 6.5 + (k % 2) * 3), k, 1);
    }
    // La ciudad, adentro del circuito y al norte.
    const casas = ['edificio1', 'edificio2', 'edificio3'];
    for (let i = 0; i < 26; i++) { const x = -330 + i * 31, z = 330 + (i % 3) * 30; if (m.distancia(x, z) > 42) m.suelto(casas[(i * 5) % 3], x, z, (i % 4) * 1.57, 0.95 + azar(i, 6) * 0.6, 1); }
    for (const [x, z, k] of [[20, 118, 1], [48, 150, 2], [245, 110, 0], [268, 78, 1], [240, 170, 2], [-80, 120, 0], [-60, 70, 1], [420, 150, 2], [430, 60, 0], [410, 230, 1]]) if (m.distancia(x, z) > 24) m.suelto(casas[k], x, z, k * 1.57, 0.7, 1);
    m.regar(['jacaranda', 'palmera', 'selva3'], 34, 14, 90, 4, [0.7, 1.1], (_x, z) => z > 0);
    m.vias();
    for (const [s, d] of [[0.03, -1], [0.1, -1], [0.02, 1], [0.34, 1], [0.62, -1]]) m.tribuna(s * L, d * (M + 4.4));
    [1, 6, 4, 3, 5, 7, 8, 2].forEach((h, i) => m.cartel(L * [0.06, 0.19, 0.27, 0.4, 0.53, 0.66, 0.79, 0.135][i], (i % 2 ? 1 : -1) * (M + 5), 8, 2, h, 1.5));
  },
};

/** La tierra colorada, el verde que se come todo y el agua que cae. */
const selva: Afiche = {
  tintas: { sol: [0.5, 0.72, -0.38], luz: [1.05, 1.03, 0.86], medio: [0.74, 0.82, 0.76], sombra: [0.4, 0.52, 0.62], niebla: 'd7e2a4', cerca: 70, lejos: 430, tapa: 0.92 },
  cielo: [[0.05, 'f6efbd'], [0.12, 'e3e8a8'], [0.21, 'bfdb9f'], [0.33, '92c79b'], [0.5, '63ad95'], [1, '3f8f88']],
  astro: { rumbo: 2.2, alto: 0.42, radio: 0.1, color: 'fffbe0', aros: [[0.32, 'c9dfa0'], [0.24, 'dbe7a6'], [0.165, 'f0eeb6']] },
  fondo: [
    { lejos: 1300, color: 'b9d49a', perfil: (a) => 60 + loma(a, 12, 1) * 130 + cresta(a, 48, 4) * 14 },
    { lejos: 1050, color: '8fbd8b', perfil: (a) => 24 + loma(a, 16, 7) * 96 + cresta(a, 96, 5) * 16 },
    { lejos: 820, color: '5f9f7c', perfil: (a) => 6 + loma(a, 14, 12) * 62 + cresta(a, 96, 6) * 16 },
  ],
  suelo: ['3f8a4d', '4c9a52', '357a47', '5fa655'],
  empinado: 'b3492e',
  relieve: (x, z, d) => 6 + cerros(x / 120 + 4, z / 120) * 30 + Math.max(0, d - 60) * 0.16,
  ruta: { asfalto: ['b8573a', 'b05136'], linea: 'e9b98a', borde: 'd98a5c', banquina: 'c96a44', piano: ['f1ede6', '2f7f5a'], baranda: '8a5a34' },
  sombraSuelo: '275c46',
  empuje: 'ffe07a',
  carteles: ['CUIDADO: TUCANES', 'YERBA LA MADRUGADA', 'CHIPÁ CALIENTE', 'SENDERO AL SALTO', 'TIERRA QUE NO SALE', 'CEDA EL PASO AL COATÍ', 'TERERÉ 24 HORAS', 'PISO MOJADO'],
  adornar(m) {
    const { ruta } = m, M = ruta.muro, L = ruta.largo;
    m.regar(['selva1', 'selva2', 'selva1', 'selva3'], 210, 4.5, 100, 3, [0.85, 1.35]);
    m.regar(['helecho', 'selva3', 'helecho'], 130, 1.6, 9, 8, [0.8, 1.3]);
    // Los yerbales, en hileras, adentro de la primera vuelta.
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const x = 150 + i * 5.2, z = 40 + j * 12; if (m.distancia(x, z) > M + 5) m.suelto('yerba', x, z, 0, 1); }
    for (const [s, l] of [[0.09, -1], [0.33, 1], [0.56, -1], [0.86, 1]]) m.alCostado('rancho', s * L, l * (M + 11), l > 0 ? -Math.PI / 2 : Math.PI / 2, 1.15);
    // Los saltos: el agua la mueve el juego.
    for (const [s, d, ancho, alto] of [[0.285, 36, 34, 26], [0.475, -42, 46, 32], [0.77, -38, 30, 24]]) m.salto(s * L, d, ancho, alto);
    for (const [s, d] of [[0.03, -1], [0.02, 1], [0.24, 1], [0.64, -1], [0.7, 1]]) m.tribuna(s * L, d * (M + 3.6));
    [1, 2, 3, 4, 5, 6, 7, 8].forEach((h, i) => m.cartel(L * [0.07, 0.17, 0.3, 0.42, 0.52, 0.6, 0.8, 0.585][i], (i % 2 ? 1 : -1) * (M + 3.6), 7.6, 1.9, h, 1.5));
  },
};

/** El atardecer en la altura: ocres, violetas y un salar que encandila. */
const puna: Afiche = {
  tintas: { sol: [-0.74, 0.42, 0.52], luz: [1.1, 0.98, 0.82], medio: [0.86, 0.7, 0.74], sombra: [0.64, 0.44, 0.66], niebla: 'f3a765', cerca: 130, lejos: 700, tapa: 0.86 },
  cielo: [[0.04, 'ffd98a'], [0.09, 'fdbf6c'], [0.16, 'f79a55'], [0.25, 'e9744f'], [0.37, 'c65563'], [0.53, '964a78'], [1, '633f7c']],
  astro: { rumbo: -0.96, alto: 0.12, radio: 0.12, color: 'fff3c9', aros: [[0.36, 'f08a50'], [0.27, 'f7a65a'], [0.19, 'fcc877']] },
  fondo: [
    { lejos: 1300, color: 'd8705c', perfil: (a) => 90 + cresta(a, 16, 2) * 210 },
    { lejos: 1130, color: 'a5506a', perfil: (a) => 40 + cresta(a, 24, 5) * 150 },
    { lejos: 960, color: '74406c', perfil: (a) => 6 + cresta(a, 32, 8) * 84 },
  ],
  suelo: ['d9924e', 'e2a35a', 'cd8145', 'c67a4e'],
  empinado: 'a8583f',
  relieve: (x, z, d) => { const h = cerros(x / 150 + 9, z / 150 + 2); return 4 + h * 66 + Math.max(0, d - 70) * 0.2; },
  ruta: { asfalto: ['5a4460', '543e5a'], linea: 'ffd27a', borde: 'f6e3c4', banquina: 'c98a56', piano: ['c8372d', 'f6e3c4'], baranda: 'e9d2b4' },
  sombraSuelo: '8a4d58',
  empuje: 'ffe07a',
  carteles: ['LLAMAS SUELTAS', '4.170 METROS', 'HOJAS DE COCA', 'ÚLTIMA NAFTA: AYER', 'EMPANADAS DE CHARQUI', 'NO HAY SEÑAL', 'ABRA DEL VIENTO', 'TOQUE BOCINA'],
  adornar(m) {
    const { ruta, obra } = m, M = ruta.muro, L = ruta.largo;
    m.regar(['cardon1', 'cardon2', 'cardon3', 'cardon1'], 120, 3, 90, 6, [0.8, 1.3]);
    m.regar(['piedra'], 70, 2, 70, 12, [0.4, 1.7]);
    for (const [s, l] of [[0.1, -1], [0.115, -1], [0.44, 1], [0.7, -1], [0.88, 1], [0.895, 1]]) m.alCostado('adobe', s * L, l * (M + 10), l > 0 ? -Math.PI / 2 : Math.PI / 2, 1.1);
    m.alCostado('capilla', 0.93 * L, -(M + 16), Math.PI / 2, 1.2);
    for (const s of [0.5, 0.52, 0.31]) m.alCostado('apacheta', s * L, M + 4.4, s * 9, 1.2);
    // El viaducto cruza por encima de la subida.
    const p = m.en(0.2 * L, 0), a = Math.atan2(m.en(0.2 * L, 9)[0] - p[0], m.en(0.2 * L, 9)[2] - p[2]) - Math.PI / 2;
    for (let i = -4; i <= 4; i++) obra.poner(m.modelo('viaducto'), p[0] + Math.cos(a) * i * 24, p[1] - 1.2, p[2] - Math.sin(a) * i * 24, a, 1);
    for (const [s, d] of [[0.03, -1], [0.02, 1], [0.5, -1], [0.6, 1], [0.64, -1]]) m.tribuna(s * L, d * (M + 3.6));
    [2, 1, 3, 4, 5, 6, 7, 8].forEach((h, i) => m.cartel(L * [0.47, 0.545, 0.07, 0.26, 0.36, 0.72, 0.485, 0.57][i], (i % 2 ? 1 : -1) * (M + 4), 7.6, 1.9, h, 1.5));
  },
};

/** De noche, con nieve: el faro, las casas de chapa y un viento que no perdona. */
const fin: Afiche = {
  tintas: { sol: [0.52, 0.6, 0.6], luz: [1.0, 1.04, 1.12], medio: [0.68, 0.78, 1.0], sombra: [0.4, 0.5, 0.84], niebla: '3f6f98', cerca: 90, lejos: 560, tapa: 0.88 },
  cielo: [[0.03, '8fd0c4'], [0.075, '62a9b4'], [0.14, '3f7fa0'], [0.24, '2c5f88'], [0.38, '22476f'], [0.56, '1a3459'], [1, '142646']],
  astro: { rumbo: 0.72, alto: 0.4, radio: 0.075, color: 'fdf7e3', aros: [[0.24, '2a5580'], [0.17, '3a6d94'], [0.115, '5a90ab']] },
  fondo: [
    { lejos: 1300, color: '9cc6d6', perfil: (a) => 120 + cresta(a, 28, 2) * 260 },
    { lejos: 1200, color: '6a9cba', perfil: (a) => 60 + cresta(a, 34, 5) * 190 },
    { lejos: 1000, color: '35628c', perfil: (a) => 10 + cresta(a, 40, 8) * 100 },
  ],
  suelo: ['dbe8f5', 'e6f0fa', 'cbdcee', 'd3e2f2'],
  empinado: '6f86ad',
  relieve: (x, z, d) => (z < -230 ? -9 : 4 + cerros(x / 130 + 1, z / 130 + 6) * 50 + Math.max(0, d - 70) * 0.24),
  ruta: { asfalto: ['39415f', '343c59'], linea: 'ffcf5c', borde: 'f1f6fb', banquina: 'b7c9e0', piano: ['e4a32b', '1b1a1f'], baranda: 'e4a32b' },
  sombraSuelo: '7f9ac4',
  empuje: 'ffd257',
  carteles: ['ACÁ SE ACABA TODO', 'CUIDADO: PINGÜINOS', 'SOPA CALIENTE', 'VIENTO FUERTE', 'A BUENOS AIRES 3.079 KM', 'CORREO DEL FIN', 'LANA Y GUANTES', 'NO DAR DE COMER'],
  adornar(m) {
    const { ruta, obra } = m, M = ruta.muro, L = ruta.largo;
    // El canal, y un barco esperando.
    for (let x = -900; x < 1200; x += 300) { obra.cara([[x, -1.5, -52], [x + 300, -1.5, -52], [x + 300, -1.5, -170], [x, -1.5, -170]], [0.15, 0.33, 0.47], true); obra.cara([[x, -1.5, -170], [x + 300, -1.5, -170], [x + 300, -1.5, -900], [x, -1.5, -900]], [0.12, 0.27, 0.42], true); }
    for (let i = 0; i < 46; i++) { const x = -300 + azar(i, 1) * 860, z = -60 - azar(i, 2) * 180, l = 3 + azar(i, 4) * 10; obra.cara([[x, -1.4, z + 0.4], [x + l, -1.4, z], [x, -1.4, z - 0.3]], [0.55, 0.78, 0.82], true); }
    obra.poner(m.modelo('barco'), 150, -1.4, -96, 1.4, 1.5);
    obra.poner(m.modelo('bote'), 20, -1.4, -78, 2.4, 1.2);
    m.regar(['pino', 'lenga', 'pino'], 170, 4, 90, 5, [0.85, 1.7], (_x, z) => z > -34);
    m.regar(['piedra'], 26, 3, 60, 15, [0.4, 1.4], (_x, z) => z > -34);
    // El pueblo, sobre la recta de largada, y el faro en la punta.
    for (let i = 0; i < 13; i++) m.alCostado(i % 2 ? 'chapa1' : 'chapa2', L * 0.955 + i * 21, -(M + 11 + (i % 3) * 5), Math.PI / 2, 1.05 + azar(i, 3) * 0.3);
    const f = m.en(0.135 * L, -(M + 24));
    m.suelto('faro', f[0], f[2], 0, 1.7, 0.4);
    m.puntos.push({ que: 'haz', x: f[0], y: m.piso(f[0], f[2]) + 25, z: f[2], giro: 0 });
    for (const s of [0.24, 0.247, 0.253, 0.66, 0.667]) m.alCostado('pinguino', s * L, M + 2.6 + azar(s, 2), s * 40, 1.25);
    for (const [s, d] of [[0.03, -1], [0.02, 1], [0.4, 1], [0.57, -1], [0.6, 1]]) m.tribuna(s * L, d * (M + 3.6));
    [1, 2, 3, 4, 5, 6, 7, 8].forEach((h, i) => m.cartel(L * [0.9, 0.225, 0.33, 0.09, 0.47, 0.54, 0.75, 0.65][i], (i % 2 ? 1 : -1) * (M + 4), 7.6, 1.9, h, 1.5));
  },
};

export const AFICHES: Record<Circuito, Afiche> = { costanera, selva, puna, fin };
