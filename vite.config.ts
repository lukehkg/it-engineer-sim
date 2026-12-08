import { defineConfig } from 'vite';

export default defineConfig({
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
