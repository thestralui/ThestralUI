import { buildBaseCSS } from '../helpers/baseCSS'
import { htmlResetCSS } from './htmlReset'

export function getBaseCSS() {
  return buildBaseCSS(htmlResetCSS)
}
