import * as Helpers from '@thestralui/helpers'

import { getConfig } from './config'
import { getAllRules, getAllSelectors } from './helpers/insertStyleRule'
import { mediaState } from './helpers/mediaState'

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
