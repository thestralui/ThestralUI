import { validStyles } from '@thestralui/helpers'
import type { StaticConfig } from '../types'

/**
 * Shared by every frontend's View. `createComponent` never mutates the config it
 * receives, so another frontend spreads this and adds its own descriptor rather
 * than touching the regular View singleton.
 */
export const viewStaticConfig: StaticConfig = {
  acceptsClassName: true,
  validStyles,
}
