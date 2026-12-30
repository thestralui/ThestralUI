import * as Helpers from '../properties/index'

import { getConfig } from '@thestralui/ui/styling/config'
import { getAllRules, getAllSelectors } from './helpers/insertStyleRule'
import { mediaState } from '@thestralui/ui/styling/media/mediaState'

const isProd = process.env.NODE_ENV === 'production'

// easy introspection
// only included in dev mode

export const ThestralUI = (() => {
  if (!isProd && process.env.NODE_ENV === 'development') {
    class ThestralUIManager {
      Helpers = Helpers

      get mediaState() {
        return { ...mediaState }
      }

      get config() {
        return getConfig()
      }

      get insertedRules() {
        return getAllRules()
      }

      get allSelectors() {
        return getAllSelectors()
      }

      get identifierToValue() {
        return identifierToValue
      }
    }
    return new ThestralUIManager()
  }
})()

const identifierToValue = new Map<string, any>()
