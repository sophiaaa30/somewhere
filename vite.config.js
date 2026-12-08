import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    VitePWA({
      registerType: 'prompt',
      injectRegister: null,
      manifest: {
        id: './',
        name: 'Somewhere',
        short_name: 'Somewhere',
        description: 'Places to go. Memories to keep.',
        start_url: './',
        scope: './',
        display: 'standalone',
        theme_color: '#faf9f5',
        background_color: '#faf9f5',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: { clientsClaim:true, globPatterns: ['**/*.{html,js,css,png,svg,webmanifest}'], cleanupOutdatedCaches: true },
    }),
  ],
});
