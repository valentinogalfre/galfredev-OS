import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // La tipografía de la marca se toma de los recursos del launcher, sin copiarla.
  server: { fs: { allow: ['..'] } },
  build: { target: 'chrome67', outDir: 'dist', assetsInlineLimit: 0, rollupOptions: { input: ['index.html', 'volante.html', 'futbol.html', 'jugador.html', 'gravedad.html', 'gravedad-celu.html', 'boxhead.html', 'boxhead-celu.html', 'enjambre.html', 'enjambre-celu.html', 'kermes.html', 'kermes-celu.html'] } },
});
