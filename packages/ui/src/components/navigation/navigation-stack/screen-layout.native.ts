import { createElement, type ReactElement } from 'react'
import { Platform } from './navigation-primitives'
import { MaterialSearchScope } from '../navigation-tabs/material-navigation'

function materialLayout({ children }: { children: ReactElement }) {
  return createElement(MaterialSearchScope, null, children)
}

export function getScreenLayout() {
  return Platform.OS === 'android' ? materialLayout : undefined
}
