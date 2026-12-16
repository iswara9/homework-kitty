import { defineConfig } from 'vitest/config'
import { existsSync } from 'node:fs'
import { VitePWA } from 'vite-plugin-pwa'

// The Juz 30 recitation is downloaded into public/audio by `npm run audio` (the deploy workflow does this).
const audioLocal = existsSync('public/audio/alafasy/114006.mp3')

// The site lives at https://iswara9.github.io/homework-kitty/
export default defineConfig({
  base: '/homework-kitty/',
  define: { __AUDIO_LOCAL__: JSON.stringify(audioLocal) },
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
        globPatterns: ['**/*.{js,css,html,png,webp,woff2,webmanifest}', 'assets/*.mp3'],
        cleanupOutdatedCaches: true,
        // take over straight away, so an update never waits for every tab to close
        skipWaiting: true,
        clientsClaim: true,
        navigateFallback: 'index.html',
        // recitation files are cached the first time they play (or when a grown-up ticks a surah),
        // not at install, so installing stays quick
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'quran-audio',
              rangeRequests: true,
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 1500 },
            },
          },
        ],
      },
    }),
  ],
  test: {
    include: ['tests/**/*.test.ts'],
  },
})
