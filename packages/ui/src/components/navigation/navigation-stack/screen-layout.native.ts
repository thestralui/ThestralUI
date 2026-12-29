import { createElement, type ReactElement } from 'react'
import { Platform } from './navigation-primitives'
import { MaterialSearchScope } from '../navigation-tabs/material-navigation'

export const screenLayout =
  Platform.OS === 'android'
    ? ({ children }: { children: ReactElement }) =>
        createElement(MaterialSearchScope, null, children)
    : undefined
