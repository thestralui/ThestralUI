'use client'

import { defineComponent } from '../defineComponent'
import { cloneElement, createContext, useContext } from 'react'
import { htmlTemplates } from '../html/htmlHosts'
import type { FontLanguageProps } from '../types/types'

export const LanguageClasses = createContext<Record<string, string>>({})

// The component and a portaled subtree use the same CSS boundary. A
// text component here would add a text ancestor and require a provider.
export function languageScope(
  children: React.ReactNode,
  classes: Record<string, string>
) {
  return cloneElement(
    htmlTemplates.span,
    { className: Object.values(classes).join(' '), style: { display: 'contents' } },
    children
  )
}

export const FontLanguage = /* @__PURE__ */ defineComponent(
  ({ children, ...props }: FontLanguageProps) => {
    const classes = { ...useContext(LanguageClasses) }
    for (const [name, language] of Object.entries(props))
      classes[name] = `t_lang-${name}-${language}`
    return (
      <LanguageClasses.Provider value={classes}>
        {languageScope(children, classes)}
      </LanguageClasses.Provider>
    )
  },
  { displayName: 'FontLanguage' }
)
