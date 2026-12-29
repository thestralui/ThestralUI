import { MEDIA } from './constants'
import type { ValueObject } from './types'

export type ThemeScriptOptions = {
  forcedTheme?: string
  storageKey: string
  attribute: string
  enableSystem: boolean
  defaultTheme: string
  value?: ValueObject
  attrs: readonly string[]
}

// The script needs to run before the first paint, ahead of provider hydration.
export function themeScript({
  forcedTheme,
  storageKey,
  attribute,
  enableSystem,
  defaultTheme,
  value,
  attrs,
}: ThemeScriptOptions): string {
  const optimization = (() => {
    if (attribute === 'class') {
      const removeClasses = attrs.map((t: string) => `d.remove('${t}')`).join(';')
      return `var d=document.documentElement.classList;${removeClasses};`
    }
    return `var d=document.documentElement;`
  })()

  const updateDOM = (name: string, literal?: boolean) => {
    name = value?.[name] || name
    const val = literal ? name : `'${name}'`

    if (attribute === 'class') {
      return `d.add(${val})`
    }

    return `d.setAttribute('${attribute}', ${val})`
  }

  const defaultSystem = defaultTheme === 'system'

  return forcedTheme
    ? `!function(){${optimization}${updateDOM(forcedTheme)}}()`
    : enableSystem
      ? `!function(){try {${optimization}var e=localStorage.getItem('${storageKey}');if("system"===e||(!e&&${defaultSystem})){var t="${MEDIA}",m=window.matchMedia(t);m.media!==t||m.matches?${updateDOM(
          'dark'
        )}:${updateDOM('light')}}else if(e){${
          value ? `var x=${JSON.stringify(value)};` : ''
        }${updateDOM(value ? 'x[e]' : 'e', true)}}${
          !defaultSystem ? `else{${updateDOM(defaultTheme)}}` : ''
        }}catch(e){}}()`
      : `!function(){try{${optimization}var e=localStorage.getItem("${storageKey}");if(e){${
          value ? `var x=${JSON.stringify(value)};` : ''
        }${updateDOM(value ? 'x[e]' : 'e', true)}}else{${updateDOM(
          defaultTheme
        )};}}catch(t){}}();`
}
