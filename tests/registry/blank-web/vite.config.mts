import { thestraluiPlugin } from '@thestralui/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// a blank thestralui web app. the thestralui plugin only needs to know about the base
// `thestralui` package + the app's config; the installed registry item is plain
// component source under components/thestralui and needs no extra wiring.
export default defineConfig({
  clearScreen: false,
  plugins: [
    react(),
    thestraluiPlugin({
      components: ['thestralui'],
      config: './thestralui.config.ts',
      useReactNativeWebLite: true,
    }),
  ],
  server: { port: 5199, strictPort: true },
  preview: { port: 5200, strictPort: true },
})
