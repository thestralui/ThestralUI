import { isAndroid, isClient } from '../runtime/environment'
import { setConfigFont } from './config'
import { writeFontStyle } from '../runtime/ports/browserStyles'
import { createFont } from './createFont'
import type { DeepVariableObject } from './createVariables'
import { createVariables } from './createVariables'
import { registerCSSVariable, variableToCSS } from './theme/variable-output'
import { nativeFontFamily as resolveFamily } from '@thestralui/core/typography/font-family'
import { fontVariables } from '../runtime/ports/fontVariables'
import type { GenericFont } from './types/types'

/**
 * Runtime dynamic insert font
 */
export function insertFont<A extends GenericFont>(
  name: string,
  fontIn: A
): DeepVariableObject<A> {
  const font = createFont(fontIn)
  const tokened = createVariables(font, name) as GenericFont
  const parsed = parseFont(tokened) as DeepVariableObject<A>
  if (
    !process.env.THESTRALUI_DID_OUTPUT_CSS &&
    process.env.THESTRALUI_TARGET === 'web' &&
    isClient
  ) {
    const fontVars = registerFontVariables(parsed)
    writeFontStyle(name, fontVars)
  }
  setConfigFont(name, tokened, parsed)
  return parsed
}

export const updateFont = insertFont

export function nativeFontFamily(stack: string) {
  return resolveFamily(stack, isAndroid)
}

export function parseFont<A extends GenericFont>(definition: A): DeepVariableObject<A> {
  const parsed: any = {}
  for (const attrKey in definition) {
    const attr = definition[attrKey]
    if (attrKey === 'family' || attrKey === 'face') {
      parsed[attrKey] = attr
    } else {
      parsed[attrKey] = {}
      for (const key in attr) {
        let val = attr[key] as any
        // Font color names resolve against the active theme at use time.
        if (attrKey === 'color' && typeof val.val === 'string') {
          val = val.val
        }
        parsed[attrKey][key] = val
      }
    }
  }
  if (
    process.env.THESTRALUI_TARGET === 'native' &&
    typeof parsed.family?.val === 'string'
  ) {
    const authored = parsed.family.val
    const family = nativeFontFamily(authored)
    if (family !== authored) {
      parsed.family = { ...parsed.family, val: family }
      if (parsed.face) {
        // createFont fills missing weights with the authored family.
        parsed.face = { ...parsed.face }
        for (const weight in parsed.face) {
          const face = parsed.face[weight]
          for (const style in face) {
            if (face[style]?.val === authored) {
              parsed.face[weight] = {
                ...parsed.face[weight],
                [style]: { ...face[style], val: family },
              }
            }
          }
        }
      }
    }
  }
  return parsed
}

export function registerFontVariables(parsedFont: any) {
  return fontVariables(parsedFont, registerCSSVariable, variableToCSS)
}
