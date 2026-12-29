import { thestraluiPlugin } from '@thestralui/vite-plugin/tailwind'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const devPort = Number(process.env.THESTRALUI_CANARY_PORT ?? 5188)

export default defineConfig({
  clearScreen: false,
  plugins: [
    react(),
    thestraluiPlugin({
      components: ['thestralui', 'thestralui/select', 'thestralui/sheet'],
      config: './thestralui.config.ts',
      useReactNativeWebLite: true,
    }),
  ],
  server: {
    port: devPort,
    strictPort: true,
  },
  preview: {
    port: devPort + 1,
    strictPort: true,
  },
})
