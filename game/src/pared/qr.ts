/** El QR llega ya calculado por el launcher: lado, guion y los módulos en hexadecimal, fila por fila. */
export function qrSvg(code: string, claro = '#ffffff', oscuro = '#111111'): string {
  const [side, bits] = code.split('-'), n = Number(side);
  if (!n || !bits) return '';
  let path = '';
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      if ((parseInt(bits[i >> 2], 16) >> (3 - (i & 3))) & 1) path += `M${x + 3} ${y + 3}h1v1h-1z`;
    }
  }
  return `<svg viewBox="0 0 ${n + 6} ${n + 6}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${claro}"/><path d="${path}" fill="${oscuro}"/></svg>`;
}
