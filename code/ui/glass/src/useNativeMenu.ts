import { useLayoutEffect, useMemo, useRef } from 'react'
import { createMenuModel, type MenuItem, type MenuWireItem } from './menuModel'

type Model = ReturnType<typeof createMenuModel>
type MenuEvent = { nativeEvent: { id: string } }
type DeferredEvent = { nativeEvent: { id: string; request: string } }
const empty: readonly MenuItem[] = []
let nextSnapshot = 0

export function useNativeMenu(items: readonly MenuItem[] = empty) {
  const model = useMemo(() => createMenuModel(items, String(++nextSnapshot)), [items])
  const mounted = useRef(false)
  const current = useRef<Model>(model)
  const presented = useRef<Model | undefined>(undefined)
  useLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      presented.current = undefined
    }
  }, [])
  useLayoutEffect(() => {
    current.current = model
  }, [model])
  // UIKit can keep a menu on screen after a row has rendered new props. Its actions
  // and loaders continue to belong to that presentation, including its nested menus.
  function owner(id: string) {
    if (!mounted.current) return
    const snapshot = id.slice(0, id.indexOf('/'))
    if (current.current.snapshot === snapshot) return current.current
    if (presented.current?.snapshot === snapshot) return presented.current
  }
  return {
    menuItems: model.items,
    onMenuDisplay: ({ nativeEvent: { id } }: MenuEvent) => {
      presented.current = owner(id)
    },
    onMenuAction: ({ nativeEvent: { id } }: MenuEvent) => owner(id)?.select(id),
    onMenuDeferred: async ({ nativeEvent: { id, request } }: DeferredEvent) => {
      const source = owner(id)
      let children: MenuWireItem[] = []
      if (source) {
        presented.current = source
        try {
          const result = await source.load(id, request)
          if (mounted.current && presented.current === source) children = result
        } catch {
          // UIKit still needs its completion when the loader fails.
        }
      }
      const module = (globalThis as any).expo?.modules?.ThestralGlass
      await module?.resolveMenuItems(request, children)
    },
  }
}
