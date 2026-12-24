import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from "@tailwindcss/vite"
import { publicPagesPlugin } from './vite.public-pages.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['VITE_', 'SEO_'])
  const backend = new URL(env.VITE_DEV_API_TARGET || env.VITE_API_BASE_URL || '/api', 'http://127.0.0.1:5000')
  const apiBase = mode === 'development' || /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?:[:/]|$)/i.test(env.VITE_API_BASE_URL ?? '')
    ? '/api'
    : env.VITE_API_BASE_URL || '/api'
  return {
    plugins: [
      react(),
      tailwindcss(),
      publicPagesPlugin({
        siteUrl: env.VITE_SITE_URL,
        apiBase,
        catalogueUrl: env.SEO_CATALOG_API_URL,
      }),
    ],
    define: { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify(apiBase) },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('/node_modules/react-dom/')) return 'react-dom'
            if (id.includes('/node_modules/recharts/')) return 'charts'
          },
        },
      },
    },
    server: {
      proxy: {
        '/api': backend.origin,
        '/uploads': backend.origin,
      },
    },
  }
})
