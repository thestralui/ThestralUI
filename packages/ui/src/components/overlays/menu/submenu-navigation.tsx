'use client'

import React, { type ReactElement, useState } from 'react'
import type { ExpoMenuAction, ExpoMenuViewProps } from '../../../runtime/ports/menu'

export function SubmenuNavigation({
  children,
}: {
  children: ReactElement<ExpoMenuViewProps>
}): ReactElement {
  const [submenus, setSubmenus] = useState(() => new Map<string, boolean>())
  return React.cloneElement(
    children,
    submenuNavigation(children.props.actions, submenus, setSubmenus)
  )
}

// Sections are inline. Only a real submenu consumes an ID from the path.
// A controlled row proposes a move and waits for its owner to commit it.
function submenuNavigation(
  actions: ExpoMenuAction[],
  state: Map<string, boolean>,
  update: (next: Map<string, boolean>) => void
) {
  function find(nodes: ExpoMenuAction[], id?: string): ExpoMenuAction | undefined {
    let fallback: ExpoMenuAction | undefined
    for (const item of nodes) {
      if (!item.subactions || item.attributes?.disabled || item.attributes?.hidden)
        continue
      const row = item.displayInline ? find(item.subactions, id) : item
      if (!row) continue
      if (id !== undefined) {
        if (row.id === id) return row
        continue
      }
      // A later controlled row can supersede an earlier remembered or
      // default selection, even when the rows live in different sections.
      if (row.open) return row
      if (row.open === undefined && (state.get(row.id) ?? row.defaultOpen))
        fallback ??= row
    }
    return fallback
  }
  const path: string[] = []
  let level = actions
  let parent: ExpoMenuAction | undefined
  for (let item = find(level); item; item = find(level)) {
    path.push(item.id)
    parent = item
    level = item.subactions!
  }
  return {
    submenuPath: path,
    onSubmenuChange: ({ nativeEvent }: { nativeEvent: { path: string[] } }) => {
      const next = nativeEvent.path
      const enter = next.length === path.length + 1
      if (!enter && next.length !== path.length - 1) return
      if (next.some((id, index) => index < path.length && path[index] !== id)) return
      const item = enter ? find(level, next[path.length]) : parent
      if (!item) return
      if (item.open === undefined) update(new Map(state).set(item.id, enter))
      item.onOpenChange?.(enter)
    },
  }
}
