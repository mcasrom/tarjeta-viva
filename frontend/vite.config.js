import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    __BUILD_DATE__: JSON.stringify(new Date().toISOString()),
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version || '0.2.11'),
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:3040',
      '/health': 'http://127.0.0.1:3040',
    },
  },
});
