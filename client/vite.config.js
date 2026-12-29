import { defineConfig } from 'vite'
import { sharePages } from './sharePages.js'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const api = process.env.API_PROXY || 'http://localhost:5001'
const proxy = { '/api': { target: api, changeOrigin: true } }

export default defineConfig({
  plugins: [
    react(),
    sharePages(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null, // main.jsx does it
      manifest: {
        name: 'College Compass',
        short_name: 'Compass',
        description: 'Find your way around Alliance University',
        theme_color: '#7b0c0c',
        background_color: '#F5EEDC',
        display: 'standalone',
        icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        globPatterns: ['index.html', '**/*.{js,css,svg,woff2}'],
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/photos/'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'campus-photos', expiration: { maxEntries: 60 } },
          },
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
