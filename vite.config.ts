import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const descriptions = {
  it: 'Prenota il tuo taglio in pochi secondi.',
  en: 'Book your haircut in seconds.',
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_')
  const language = env.VITE_DEFAULT_LANGUAGE === 'en' ? 'en' : 'it'
  const appName = env.VITE_APP_NAME || 'Barber App'
  const shortName = env.VITE_APP_SHORT_NAME || (env.VITE_APP_NAME ? appName : 'Barber')
  const description = descriptions[language]

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'app-meta',
        transformIndexHtml: (html) =>
          html
            .replace('%APP_LANG%', language)
            .replaceAll('%APP_NAME%', appName)
            .replace('%APP_SHORT_NAME%', shortName)
            .replace('%APP_DESCRIPTION%', description),
      },
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: appName,
          short_name: shortName,
          description,
          lang: language,
          start_url: '/',
          scope: '/',
          display: 'standalone',
          background_color: '#f5f5f5',
          theme_color: '#ffffff',
          icons: [
            { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png}'],
          navigateFallback: '/index.html',
          cleanupOutdatedCaches: true,
        },
      }),
    ],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/ },
              { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ },
              { name: 'vendor', test: /node_modules[\\/]/ },
            ],
          },
        },
      },
    },
  }
})
