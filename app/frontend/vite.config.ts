import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';

// `npm run dev` serves the pages and hands API requests to a running example application.
const server = process.env.VENRA_URL ?? 'http://localhost:5555';

export default defineConfig({
  plugins: [tailwindcss(), vue()],
  build: { outDir: '../web', emptyOutDir: true, target: 'es2022' },
  server: { proxy: { '/api': server } },
});
