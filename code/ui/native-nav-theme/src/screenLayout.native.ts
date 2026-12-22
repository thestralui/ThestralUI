import { createElement, type ReactElement } from 'react'
import { getNativeCapabilities } from '@thestralui/web'
import { MaterialSearchScope } from './materialNavigation'

export const screenLayout =
  getNativeCapabilities().platform === 'android'
    ? ({ children }: { children: ReactElement }) =>
        createElement(MaterialSearchScope, null, children)
    : undefined
