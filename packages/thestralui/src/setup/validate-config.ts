import { createThestralUI as createThestralUICore } from './runtime'
import type { CreateThestralUIProps } from '../entries/styling'

/**
 * Adds some helpful validation at dev time only for `thestralui` specifically
 **/

export const createThestralUI: typeof createThestralUICore =
  process.env.NODE_ENV !== 'development'
    ? createThestralUICore
    : <Conf extends CreateThestralUIProps>(conf: Conf) => {
        const thestraluiConfig = createThestralUICore(conf)

        // others must define subset of size tokens
        const expected = Object.keys(thestraluiConfig.tokensParsed.size)
        for (const name of ['radius', 'zIndex'] as const) {
          const tokenSet = thestraluiConfig.tokensParsed[name]
          const received = Object.keys(tokenSet)
          if (received.length > 0 && !received.some((rk) => expected.includes(rk))) {
            throw new Error(`
createThestralUI() invalid tokens.${name}:

Received: ${received.join(', ')}

Expected a subset of: ${expected.join(', ')}

`)
          }
        }

        return thestraluiConfig
      }
