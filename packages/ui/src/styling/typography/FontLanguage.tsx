'use client'

import { defineComponent } from '../defineComponent'
import { cloneElement, createContext, useContext } from 'react'
import { htmlTemplates } from '../html/htmlHosts'
import type { FontLanguageProps } from '../types/types'

export const LanguageClasses = createContext<Record<string, string>>({})

// The component and a portaled subtree use the same CSS boundary. A
// text component here would add a text ancestor and require a provider.
export function languageScopeProps(classes: Record<string, string>) {
  return {
    className: Object.values(classes).join(' '),
    style: { display: 'contents' },
  } as const
}

export const FontLanguage = /* @__PURE__ */ defineComponent(
  ({ children, ...props }: FontLanguageProps) => {
    const classes = { ...useContext(LanguageClasses) }
    for (const [name, language] of Object.entries(props))
      classes[name] = `t_lang-${name}-${language}`
    return (
      <LanguageClasses.Provider value={classes}>
        {cloneElement(htmlTemplates.span, languageScopeProps(classes), children)}
      </LanguageClasses.Provider>
    )
  },
  { displayName: 'FontLanguage' }
)
