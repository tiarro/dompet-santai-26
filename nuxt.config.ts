// https://nuxt.com/docs/api/configuration/nuxt-config
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  runtimeConfig: {
    assistant: {
      modelUrl: '',
      modelKey: '',
      model: '',
      telegramBot: '',
      telegramGatewayKey: ''
    },
    profileStorage: {
      url: process.env.NUXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '',
      secretKey: process.env.SUPABASE_SECRET_KEY || ''
    }
  },
  modules: ['@nuxtjs/supabase', '@vite-pwa/nuxt'],
  supabase: {
    redirect: false,
    cookieOptions: {
      secure: process.env.NODE_ENV === 'production',
    },
    types: '~~/shared/types/database.ts',
    url: process.env.NUXT_PUBLIC_SUPABASE_URL
      || process.env.SUPABASE_URL
      || 'https://placeholder.supabase.co',
    key: process.env.NUXT_PUBLIC_SUPABASE_KEY
      || process.env.SUPABASE_KEY
      || process.env.SUPABASE_PUBLISHABLE_KEY
      || process.env.SUPABASE_ANON_KEY
      || 'placeholder-anon-key'
  },
  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: 'Dompet Santai',
      short_name: 'Dompet Santai',
      description: 'Catatan keuangan pribadi yang sederhana.',
      lang: 'id',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      background_color: '#18151f',
      theme_color: '#533388',
      icons: [
        { src: '/brand/saldo-tumbuh-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/brand/saldo-tumbuh-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/brand/saldo-tumbuh-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    strategies: 'injectManifest',
    // Nuxt's source directory is `app/`; the worker lives at the repository
    // root so the PWA module must resolve one level up.
    srcDir: '../service-worker',
    filename: 'sw.ts',
    includeAssets: ['pwa.svg', 'avatar-default.svg', 'favicon.ico'],
    injectManifest: {
      // Include public assets explicitly so the navigation fallback is precached.
      additionalManifestEntries: [{
        url: '/offline.html',
        revision: createHash('sha256').update(readFileSync(new URL('./public/offline.html', import.meta.url))).digest('hex'),
      }],
      globPatterns: ['**/*.{js,css,ico,png,svg,woff2}', 'brand/*.webp'],
      // OCR is loaded on demand, rather than downloading every engine variant
      // during PWA installation. These files contain no account data.
      globIgnores: ['**/ocr/**', '**/receipt-ocr-worker.js'],
    },
    devOptions: {
      enabled: false,
    },
  },
})

