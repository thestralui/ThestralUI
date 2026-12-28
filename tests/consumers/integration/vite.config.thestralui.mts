import { thestraluiPlugin } from '@thestralui/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The regular ThestralUI build of the same app: same compiler, same components, no
// official Tailwind engine. The integration test builds it as the baseline for how
// much CSS `@thestralui/tailwind/vite` adds on top.
export default defineConfig({
  clearScreen: false,
  plugins: [
    react(),
    thestraluiPlugin({
      components: ['thestralui', '@thestralui/tailwind'],
      config: 'src/thestralui.config.ts',
      useReactNativeWebLite: true,
    }),
  ],
})
