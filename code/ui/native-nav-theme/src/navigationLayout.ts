import { createContext } from 'react'

export const wideNavigationWidth = 768
export const ExpandedSplit = createContext(false)
export const NavigationDirection = createContext<'rtl' | 'ltr' | undefined>(undefined)
