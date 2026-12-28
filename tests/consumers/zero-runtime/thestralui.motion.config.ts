import { animationsMotion } from '@thestralui/config/animations-motion'
import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI } from 'thestralui'

// The rule 5 config control: a driver whose outputStyle is not 'css' means every
// animated component in this graph needs a component animation runtime.
export const config = createThestralUI({ ...defaultConfig, animations: animationsMotion })

export default config
