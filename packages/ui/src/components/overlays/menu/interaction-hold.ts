import { ComponentContext, useConfiguration } from '../../../styling/ComponentContext'
import { createElement, type ReactNode } from 'react'

// A hold can finish before React renders the menu. Share the live ref with
// the trigger's subtree only, so the menu's own actions remain available.
export function InteractionHold({
  value,
  children,
}: {
  value: NonNullable<ReturnType<typeof useConfiguration>['androidMenuHold']>
  children: ReactNode
}) {
  const parent = useConfiguration()
  return createElement(
    ComponentContext.Provider,
    { ...parent, androidMenuHold: value },
    children
  )
}
