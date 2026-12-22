import type { Hoja, Pincel } from './atlas.ts';

/** Una placa de video de mentira para los tests: acepta todo y cuenta lo que se le pide dibujar. */
export function placaFalsa(): { gl: WebGLRenderingContext; cuenta: { dibujos: number; indices: number; texturas: number } } {
  const cuenta = { dibujos: 0, indices: 0, texturas: 0 };
  const propias: Record<string, unknown> = {
    drawElements: (_: number, n: number) => { cuenta.dibujos++; cuenta.indices += n; },
    drawingBufferWidth: 1280, drawingBufferHeight: 720,
    getShaderParameter: () => true,
    createTexture: () => ({ n: ++cuenta.texturas }),
    createProgram: () => ({}), createShader: () => ({}), createBuffer: () => ({}), createFramebuffer: () => ({}), getUniformLocation: () => ({}),
  };
  const gl = new Proxy(propias, { get: (t, k) => (k in t ? t[k as string] : typeof k === 'string' && /^[A-Z_0-9]+$/.test(k) ? 1 : () => undefined) });
  return { gl: gl as unknown as WebGLRenderingContext, cuenta };
}

/** Un pincel de mentira: no pinta, pero contesta lo que hace falta para acomodar la lámina. */
export const hojaFalsa: Hoja = (w, h) => {
  const nada = () => undefined;
  const c = new Proxy({} as Record<string, unknown>, {
    get: (t, k) => (k in t ? t[k as string] : k === 'measureText' ? (s: string) => ({ width: s.length * 12 }) : /Gradient$/.test(String(k)) ? () => ({ addColorStop: nada }) : nada),
    set: (t, k, v) => { t[k as string] = v; return true; },
  });
  return { canvas: { width: w, height: h } as unknown as TexImageSource, c: c as unknown as Pincel };
};
