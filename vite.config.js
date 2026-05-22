import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apps.png'],
      manifest: {
        name: 'FitTrack Personal',
        short_name: 'FitTrack',
        description: 'Personal workout tracker and AI coach',
        theme_color: '#020617', // slate-950
        background_color: '#020617',
        display: 'standalone',
        icons: [
          {
            src: 'apps.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'apps.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'apps.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ],
})
