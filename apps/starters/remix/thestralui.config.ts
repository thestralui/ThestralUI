import { defaultConfig } from '@thestralui/config/v6'
import { themes } from '@thestralui/config/v6'
import { createThestralUI } from 'thestralui'

export const config = createThestralUI({ ...defaultConfig, themes })

export default config

export type Conf = typeof config

declare module 'thestralui' {
  interface ThestralUICustomConfig extends Conf {}
}
