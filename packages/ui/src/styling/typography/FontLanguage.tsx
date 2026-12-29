'use client'

import { defineComponent } from '../defineComponent'
import { createContext, useContext } from 'react'
import { getThemedChildren } from '../theme/Theme'
import type { FontLanguageProps } from '../types/types'

export const LanguageClasses = createContext<Record<string, string>>({})

export const FontLanguage = /* @__PURE__ */ defineComponent(
  ({ children, ...props }: FontLanguageProps) => {
    const classes = { ...useContext(LanguageClasses) }
    for (const [name, language] of Object.entries(props))
      classes[name] = `t_lang-${name}-${language}`
    return (
      <LanguageClasses.Provider value={classes}>
        {getThemedChildren(children, {
          languageClassName: Object.values(classes).join(' '),
        })}
      </LanguageClasses.Provider>
    )
  },
  { displayName: 'FontLanguage' }
)
