import { animations } from '@thestralui/config/animations-css'
import { defaultConfig as v6 } from '@thestralui/config/v6'
import { createThestralUI } from 'thestralui'

const config = createThestralUI({
  ...v6,
  animations,
  themes: {
    ...v6.themes,
    light: {
      ...v6.themes.light,
      canaryTheme: '#0f766e',
    },
    dark: {
      ...v6.themes.dark,
      canaryTheme: '#5eead4',
    },
  },
  tokens: {
    ...v6.tokens,
    color: {
      ...v6.tokens.color,
      'canary-token': '#7c3aed',
    },
    space: {
      ...v6.tokens.space,
      4: 18,
    },
  },
})

export type CanaryConfig = typeof config

declare module 'thestralui' {
  interface ThestralUICustomConfig extends CanaryConfig {}
}

export default config
