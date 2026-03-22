import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import cesium from 'vite-plugin-cesium';
import { spacetrackProxyPlugin } from './vite-plugin-spacetrack-proxy';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
  plugins: [react(), cesium(), spacetrackProxyPlugin()],
  server: {
    port: 5173,
    host: true,
    strictPort: false,
  },
  build: {
    chunkSizeWarningLimit: 2000,
  },
});
