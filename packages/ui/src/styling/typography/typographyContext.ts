'use client'

import { createElement, useContext, useMemo, type ReactNode } from 'react'
import { isAndroid } from '../../runtime/environment'
import { useAccessibleLayout } from '../media/useAccessibleLayout'
import { TypographyContext, useTypographyOptions } from './typographyOptions'
export { useTypographyOptions } from './typographyOptions'

import {
  getTypography,
  type TypographyOptions,
  type TypographyRole,
} from './typographyTokens'

// Android fontScale comes from native Dimensions. Web previews use the largeText option.
const useLargeAndroidText =
  process.env.THESTRALUI_TARGET === 'native' && isAndroid
    ? useAccessibleLayout
    : () => false

export function TypographyProvider({
  children,
  ...options
}: TypographyOptions & { children?: ReactNode }) {
  const parent = useContext(TypographyContext)
  const systemLargeText = useLargeAndroidText()
  const largeText = options.largeText ?? parent.largeText ?? systemLargeText
  const { language, platform, bodyFamily, headingFamily, roles, scale, wide, boldText } =
    options
  const value = useMemo(
    () => ({
      language: language ?? parent.language,
      platform: platform ?? parent.platform,
      bodyFamily: bodyFamily ?? parent.bodyFamily,
      headingFamily: headingFamily ?? parent.headingFamily,
      boldText: boldText ?? parent.boldText,
      largeText,
      roles: roles ? { ...parent.roles, ...roles } : parent.roles,
      scale: scale ?? parent.scale,
      wide: wide ?? parent.wide,
    }),
    [
      parent,
      language,
      platform,
      bodyFamily,
      headingFamily,
      roles,
      scale,
      wide,
      boldText,
      largeText,
    ]
  )
  return createElement(TypographyContext.Provider, { value }, children)
}

export function useTypography(
  role: TypographyRole,
  layout?: Parameters<typeof getTypography>[2]
) {
  const options = useTypographyOptions()
  return useMemo(() => getTypography(role, options, layout), [role, options, layout])
}
