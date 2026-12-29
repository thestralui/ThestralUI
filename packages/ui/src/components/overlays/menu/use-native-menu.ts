import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { createMenuModel, type MenuItem, type MenuWireItem } from './menu.model'

type Model = ReturnType<typeof createMenuModel>
type MenuEvent = { nativeEvent: { id: string } }
type DeferredEvent = { nativeEvent: { id: string; request: string } }
const empty: readonly MenuItem[] = []
let nextSnapshot = 0

export function useNativeMenu(
  items: readonly MenuItem[] = empty,
  onCommit?: () => void,
  singleSelection = false
) {
  const model = useMemo(() => createMenuModel(items, String(++nextSnapshot)), [items])
  const mounted = useRef(false)
  const current = useRef<Model>(model)
  const presented = useRef<Model | undefined>(undefined)
  const dismissed = useRef<string | undefined>(undefined)
  useLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      presented.current?.cancelLoads()
      presented.current = undefined
    }
  }, [])
  useLayoutEffect(() => {
    current.current = model
    // A controlled popup is rebuilt from the committed choice. Its previous
    // selection must not be routed through either the new or old listener.
    if (singleSelection) presented.current = undefined
  }, [model, singleSelection])
  // UIKit can keep a menu on screen after a row has rendered new props. Its actions
  // and loaders continue to belong to that presentation, including its nested menus.
  function owner(id: string) {
    if (!mounted.current) return
    const snapshot = id.slice(0, id.indexOf('/'))
    if (dismissed.current === snapshot) return
    if (current.current.snapshot === snapshot) return current.current
    if (presented.current?.snapshot === snapshot) return presented.current
  }
  return {
    // A preview transition can finish after a recycled row has retired its menu.
    ...(onCommit && {
      onCommit: () => {
        if (mounted.current) onCommit()
      },
    }),
    menuItems:
      getNativeCapabilities().platform === 'android'
        ? JSON.stringify(model.items)
        : model.items,
    onMenuDisplay: ({ nativeEvent: { id } }: MenuEvent) => {
      if (id.startsWith(current.current.snapshot + '/')) dismissed.current = undefined
      presented.current = owner(id)
    },
    onMenuDismiss: () => {
      const active = presented.current ?? current.current
      active.cancelLoads()
      dismissed.current = active.snapshot
      presented.current = undefined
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
      try {
        const modules = getNativeCapabilities().modules
        if (getNativeCapabilities().platform === 'android')
          await modules.ThestralMaterialControls?.resolveMenuItems(
            request,
            JSON.stringify(children)
          )
        else await modules?.ThestralGlass?.resolveMenuItems(request, children)
      } catch {
        // The presenter may have dismissed and retired this completion.
        // Native events have no caller to handle a rejected promise.
      }
    },
  }
}
