import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI } from 'thestralui'

const config = createThestralUI(defaultConfig)
type Config = typeof config
declare module 'thestralui' {
  interface ThestralUICustomConfig extends Config {}
}
export default config
