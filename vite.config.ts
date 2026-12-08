import { defineConfig } from 'vite';

export default defineConfig({
  // relative base → works on GitHub Pages subpath AND on the custom domain root
  base: './',
  build: {
    outDir: 'dist/client',
    chunkSizeWarningLimit: 2000,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:7860',
    },
  },
});
