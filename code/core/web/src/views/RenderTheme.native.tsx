import { memo, useInsertionEffect, type ReactNode } from 'react'
import { NativeRenderTheme } from '../hooks/useThemeState'
import type { ThemeState } from '../types'

function provisionalTheme(snapshot: ThemeState | undefined) {
  return {
    get snapshot() {
      return snapshot
    },
    commit() {
      snapshot = undefined
    },
  }
}

// Reused elements follow native scope broadcasts. New child renders need the
// tentative palette, scoped to their own tree until React commits the provider.
export const RenderTheme = memo(
  function RenderTheme({ state, children }: { state: ThemeState; children: ReactNode }) {
    const render = provisionalTheme(state)
    useInsertionEffect(render.commit)
    return (
      <NativeRenderTheme.Provider value={render}>{children}</NativeRenderTheme.Provider>
    )
  },
  (prev, next) => prev.children === next.children && prev.state.id === next.state.id
)
