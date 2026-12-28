import tailwindcss from '@tailwindcss/vite'
import { thestraluiPlugin } from '@thestralui/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Tailwind v4 oracle via its vite plugin (module-graph content detection).
// the thestralui leg runs WITHOUT the compiler (disableExtraction) so we test the pure runtime
// className → style path; thestralui converts+removes the classes, so the loaded tailwind CSS
// never matches thestralui's DOM (safe to load globally).
export default defineConfig({
  optimizeDeps: {
    include: ['@thestralui/tailwind', '@thestralui/core/internal-runtime'],
  },
  plugins: [
    tailwindcss(),
    react(),
    thestraluiPlugin({
      components: ['thestralui'],
      config: 'src/thestralui.config.ts',
      disableExtraction: true,
    }),
  ],
  resolve: {
    dedupe: ['@thestralui/tailwind'],
  },
  server: {
    fs: { allow: ['..', '../..'] },
  },
})
