import { reactRouter } from '@react-router/dev/vite'
import { defineConfig } from 'vite'
import { thestraluiPlugin } from '@thestralui/vite-plugin'

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  plugins: [reactRouter(), thestraluiPlugin()],
})
