import { isAndroid } from '@thestralui/constants'
import { setConfigFont } from './config'
import { FONT_DATA_ATTRIBUTE_NAME } from './constants/constants'
import { createFont } from './createFont'
import type { DeepVariableObject } from './createVariables'
import { createVariables } from './createVariables'
import { registerCSSVariable, variableToCSS } from './helpers/registerCSSVariable'
import type { GenericFont, Variable } from './types'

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
    typeof document !== 'undefined'
  ) {
    const fontVars = registerFontVariables(parsed)
    const styleElement: HTMLStyleElement =
      document.querySelector(`style[${FONT_DATA_ATTRIBUTE_NAME}="${name}"]`) ||
      document.createElement('style')
    styleElement.innerText = `:root .font_${name} {${fontVars.join(';')}}`
    styleElement.setAttribute(FONT_DATA_ATTRIBUTE_NAME, name)
    document.head.appendChild(styleElement)
  }
  setConfigFont(name, tokened, parsed)
  return parsed
}

export const updateFont = insertFont

export function nativeFontFamily(stack: string) {
  const list = stack.trimStart()
  const quote = list[0] === '"' || list[0] === "'" ? list[0] : ''
  const end = quote || ','
  let family = ''
  for (let i = quote ? 1 : 0; i < list.length; i++) {
    if (list[i] === end) break
    // Escaped punctuation is part of the registered font name.
    if (list[i] === '\\' && i + 1 < list.length) i++
    family += list[i]
  }
  if (!quote) family = family.trimEnd()
  switch (family.toLowerCase()) {
    case 'system':
    case '-apple-system':
    case 'blinkmacsystemfont':
    case 'system-ui':
    case 'ui-sans-serif':
    case 'sans-serif':
      return isAndroid ? 'sans-serif' : 'System'
    default:
      return family
  }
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
  if (!process.env.THESTRALUI_DID_OUTPUT_CSS) {
    const response: string[] = []

    for (const fkey in parsedFont) {
      if (fkey === 'face') continue
      if (fkey === 'family') {
        const val = parsedFont[fkey] as Variable
        registerCSSVariable(val)
        response.push(variableToCSS(val))
      } else {
        for (const fskey in parsedFont[fkey]) {
          const fval = parsedFont[fkey][fskey]
          if (typeof fval === 'string') {
            // theme references do not register font variables
          } else {
            const val = parsedFont[fkey][fskey] as Variable
            registerCSSVariable(val)
            response.push(variableToCSS(val))
          }
        }
      }
    }
    return response
  }
  return []
}
