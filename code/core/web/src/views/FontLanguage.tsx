import { createContext, useContext } from 'react'
import type { FontLanguageProps } from '../types'

export const LanguageClasses = createContext<Record<string, string>>({})

export const FontLanguage = ({ children, ...props }: FontLanguageProps) => {
  const classes = { ...useContext(LanguageClasses) }
  for (const [name, language] of Object.entries(props))
    classes[name] = `t_lang-${name}-${language}`
  return (
    <LanguageClasses.Provider value={classes}>
      <span style={{ display: 'contents' }} className={Object.values(classes).join(' ')}>
        {children}
      </span>
    </LanguageClasses.Provider>
  )
}

FontLanguage['displayName'] = 'FontLanguage'
