import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const api = process.env.API_PROXY || 'http://localhost:5001'
const proxy = { '/api': { target: api, changeOrigin: true } }

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'College Compass',
        short_name: 'Compass',
        description: 'Find your way around Alliance University',
        theme_color: '#7b0c0c',
        background_color: '#ffffff',
        display: 'standalone',
        icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            // Places, people, schools and the campus map stay readable offline after one visit.
            // Routes are left out: their URLs can hold the visitor's position.
            urlPattern: ({ url }) => /^\/api\/(map|(places|faculty|schools)(\/[^/]+)?)$/.test(url.pathname),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'campus-data', expiration: { maxEntries: 200 }, cacheableResponse: { statuses: [200] } },
          },
        ],
      },
    }),
  ],
  server: { port: 3000, proxy },
  preview: { port: 3000, proxy },
})
