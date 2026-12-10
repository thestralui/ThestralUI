'use client'

import { createElement, useContext, useMemo, type ReactNode } from 'react'
import { TypographyContext, useTypographyOptions } from './typographyOptions'
export { useTypographyOptions } from './typographyOptions'

import {
  getTypography,
  type TypographyOptions,
  type TypographyRole,
} from './typographyTokens'

export function TypographyProvider({
  children,
  ...options
}: TypographyOptions & { children?: ReactNode }) {
  const parent = useContext(TypographyContext)
  const { language, platform, bodyFamily, headingFamily, roles, scale, wide, boldText } =
    options
  const value = useMemo(
    () => ({
      language: language ?? parent.language,
      platform: platform ?? parent.platform,
      bodyFamily: bodyFamily ?? parent.bodyFamily,
      headingFamily: headingFamily ?? parent.headingFamily,
      boldText: boldText ?? parent.boldText,
      roles: roles ? { ...parent.roles, ...roles } : parent.roles,
      scale: scale ?? parent.scale,
      wide: wide ?? parent.wide,
    }),
    [parent, language, platform, bodyFamily, headingFamily, roles, scale, wide, boldText]
  )
  return createElement(TypographyContext.Provider, { value }, children)
}

export function useTypography(role: TypographyRole, layout?: 'compactTab') {
  const options = useTypographyOptions()
  return useMemo(() => getTypography(role, options, layout), [role, options, layout])
}
