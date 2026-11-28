import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages hosts this project under /dibuzz-digital/; other hosts use the domain root.
  base: process.env.GITHUB_PAGES === 'true' ? '/dibuzz-digital/' : '/',
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
})
