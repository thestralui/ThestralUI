import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI } from 'thestralui'

const thestraluiConfig = createThestralUI(defaultConfig)

export type Conf = typeof thestraluiConfig

declare module 'thestralui' {
  interface ThestralUICustomConfig extends Conf {}
}

export default thestraluiConfig
