import { animationsCSS } from '@thestralui/config/animations-css'
import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI } from 'thestralui'

// CSS animation driver only: zero-runtime rule 5.
export const config = createThestralUI({ ...defaultConfig, animations: animationsCSS })

export default config

export type Conf = typeof config

declare module 'thestralui' {
  interface ThestralUICustomConfig extends Conf {}

  // Rule 5 names a driver that is unavailable to the CSS-only compiler.
  interface TypeOverride {
    animationDrivers(): 'motion'
  }
}
