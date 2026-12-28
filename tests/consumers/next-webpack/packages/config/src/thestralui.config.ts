import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI } from 'thestralui'
import { bodyFont, headingFont } from './fonts'
import { animations } from './animations'

export const config = createThestralUI({
  ...defaultConfig,
  animations,
  fonts: {
    body: bodyFont,
    heading: headingFont,
  },
})
