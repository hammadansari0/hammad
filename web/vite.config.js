import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Two builds: the browser assets (web-build/client) and the renderer the API
// runs on publish (web-build/server/render.mjs).
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwindcss()],
  base: '/',
  publicDir: isSsrBuild ? false : 'public',
  build: {
    outDir: isSsrBuild ? '../web-build/server' : '../web-build/client',
    emptyOutDir: true,
    // Not "assets": the CMS uses that, and its preview loads both.
    assetsDir: 'site-assets',
    rollupOptions: isSsrBuild ? { output: { entryFileNames: 'render.mjs' } } : {},
  },
  // The server has no node_modules for web/, so the renderer bundles its own.
  ssr: isSsrBuild ? { noExternal: true } : {},
  define: isSsrBuild ? { 'process.env.NODE_ENV': '"production"' } : {},
  server: {
    proxy: {
      '/api': 'http://localhost:4000',
      '/uploads': 'http://localhost:4000',
    },
  },
}));
