import React from 'react'
import { ComponentContext } from '../ComponentContext'
import type { FontLanguageProps } from '../types/types'

export function FontLanguage({ children, ...props }: FontLanguageProps) {
  const parentProps = React.useContext(ComponentContext)
  const language = { ...parentProps.language, ...props }
  return (
    <ComponentContext.Provider {...parentProps} language={language}>
      {children}
    </ComponentContext.Provider>
  )
}
