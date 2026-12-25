'use client'

import { createContext, useContext } from 'react'
import { getThemedChildren } from './Theme'
import type { FontLanguageProps } from '../types'

export const LanguageClasses = createContext<Record<string, string>>({})

export const FontLanguage = ({ children, ...props }: FontLanguageProps) => {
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
}

FontLanguage['displayName'] = 'FontLanguage'
