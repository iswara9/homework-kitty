import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'

// The site lives at https://iswara9.github.io/homework-kitty/
export default defineConfig({
  base: '/homework-kitty/',
  plugins: [
    VitePWA({
      // Same file names as the old hand-written version, so installed copies upgrade in place.
      filename: 'sw.js',
      manifestFilename: 'manifest.webmanifest',
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icons/*.png'],
      manifest: {
        name: 'Homework Kitty',
        short_name: 'Kitty',
        description: 'Look after a cat by doing fun homework.',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#fff4ea',
        theme_color: '#fff4ea',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,woff2,webmanifest}'],
        cleanupOutdatedCaches: true,
        // take over straight away, so an update never waits for every tab to close
        skipWaiting: true,
        clientsClaim: true,
        navigateFallback: 'index.html',
      },
    }),
  ],
  test: {
    include: ['tests/**/*.test.ts'],
  },
})
