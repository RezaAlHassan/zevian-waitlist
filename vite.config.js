import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'url'
import base44 from '@base44/vite-plugin'

// https://vite.dev/config/
export default defineConfig({
  // index.html is the landing page for sales managers and founders.html the one for founders. app.html serves /privacy, /terms and the not found page.
  appType: 'mpa',
  build: { rollupOptions: { input: ['index.html', 'founders.html', 'app.html'] } },
  plugins: [react(), base44()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
