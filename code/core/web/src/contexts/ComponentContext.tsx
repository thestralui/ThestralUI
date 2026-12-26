'use client'

import { useContext } from 'react'
import { createStyledContext } from '../helpers/createStyledContext'
import type { ComponentContextI, ThestralUIElement } from '../types'

// Owned by the presenter, outside the public provider configuration.
type ComponentContextValue = ComponentContextI & {
  fieldsetDisabled?: boolean
  pressAxis?: 'row' | 'column'
  pressGap?: number
  nativeOverlayRoot?: React.RefObject<ThestralUIElement | null>
}

const componentContextKeys = [
  'disableSSR',
  'inText',
  ...(process.env.THESTRALUI_TARGET === 'native'
    ? (['parentFontSize', 'parentLineHeight', 'animatedText'] as const)
    : []),
  'language',
  'animationDriver',
  'setParentFocusState',
  'insets',
] as const

export const ComponentContext = createStyledContext<
  ComponentContextValue,
  (typeof componentContextKeys)[number]
>(
  {
    disableSSR: undefined,
    inText: false,
    ...(process.env.THESTRALUI_TARGET === 'native' && {
      parentFontSize: undefined,
      parentLineHeight: undefined,
      animatedText: null,
    }),
    language: null,
    animationDriver: null,
    setParentFocusState: null,
    insets: null,
  },
  {
    keys: componentContextKeys,
  }
)

export const useConfiguration = () => {
  return useContext(ComponentContext)
}
