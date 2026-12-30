import { buildBaseCSS } from '@thestralui/web/styling/base-css'
import { htmlResetCSS } from './htmlReset'

export function getBaseCSS() {
  return buildBaseCSS(htmlResetCSS)
}
