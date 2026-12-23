import { createElement, type ReactElement } from 'react'
import { Platform } from './navigationPrimitives'
import { MaterialSearchScope } from './materialNavigation'

export const screenLayout =
  Platform.OS === 'android'
    ? ({ children }: { children: ReactElement }) =>
        createElement(MaterialSearchScope, null, children)
    : undefined
