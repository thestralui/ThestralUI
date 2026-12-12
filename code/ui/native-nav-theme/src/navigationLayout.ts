import { createContext } from 'react'

export const wideNavigationWidth = 768
export const NavigationDirection = createContext<'rtl' | 'ltr' | undefined>(undefined)
