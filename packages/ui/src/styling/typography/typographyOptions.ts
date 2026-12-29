'use client'

import { createContext, useContext, useMemo } from 'react'
import { getConfigMaybe } from '../config'
import type { TypographyOptions } from './typographyTokens'

export const TypographyContext = createContext<TypographyOptions>({})

export function useTypographyOptions(): TypographyOptions {
  const value = useContext(TypographyContext)
  const fonts = getConfigMaybe()?.fonts
  const body = fonts?.body?.family
  const bodyFamily = value.bodyFamily ?? (typeof body === 'string' ? body : body?.val)
  const heading = fonts?.heading?.family
  const headingFamily =
    value.headingFamily ?? (typeof heading === 'string' ? heading : heading?.val)
  return useMemo(
    () => ({ ...value, bodyFamily, headingFamily }),
    [value, bodyFamily, headingFamily]
  )
}
