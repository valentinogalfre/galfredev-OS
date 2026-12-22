import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // La tipografía de la marca se toma de los recursos del launcher, sin copiarla.
  server: { fs: { allow: ['..'] } },
  // El servidor del proyector solo sirve nombres sin puntos de más: los trozos se renombran.
  build: { target: 'chrome67', outDir: 'dist', assetsInlineLimit: 0, rollupOptions: { output: { chunkFileNames: (c) => `assets/${c.name.replace(/[^A-Za-z0-9_-]/g, '-')}-[hash].js` }, input: ['index.html', 'volante.html', 'futbol.html', 'jugador.html', 'patas.html', 'patas-celu.html', 'corte.html', 'corte-celu.html', 'enjambre.html', 'enjambre-celu.html', 'kermes.html', 'kermes-celu.html', 'historial.html', 'prueba.html'] } },
});
