'use client'

import { isWeb } from '@thestralui/constants'
import {
  cloneElement,
  createContext,
  createElement,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useSyncExternalStore,
  type ReactElement,
} from 'react'

type Association = {
  captions: Map<symbol, string>
  controls: Set<() => void>
}
const associations = new Map<string, Association>()

function entry(id: string) {
  let association = associations.get(id)
  if (!association) {
    association = { captions: new Map(), controls: new Set() }
    associations.set(id, association)
  }
  return association
}

function notify(id: string, association: Association) {
  if (!association.captions.size && !association.controls.size) associations.delete(id)
  for (const update of association.controls) update()
}

/** Labels and their controls may mount in either order or in separate subtrees. */
export function registerNativeControlLabel(id: string, text: string): () => void {
  const association = entry(id)
  const token = Symbol()
  association.captions.set(token, text)
  notify(id, association)
  return () => {
    if (association.captions.delete(token)) notify(id, association)
  }
}

function useNativeCaption(id?: string): string | undefined {
  const subscribe = useCallback(
    (update: () => void) => {
      if (!id) return () => {}
      const association = entry(id)
      association.controls.add(update)
      notify(id, association)
      return () => {
        association.controls.delete(update)
        notify(id, association)
      }
    },
    [id]
  )
  const read = () => {
    const association = id && associations.get(id)
    // Matching the focus registry, never guess between duplicate IDs.
    if (!association || association.controls.size !== 1) return
    return Array.from(association.captions.values()).join(' ') || undefined
  }
  return useSyncExternalStore(subscribe, read, () => undefined)
}

export const useNativeControlLabel =
  process.env.THESTRALUI_TARGET === 'web' || isWeb
    ? (_id?: string) => undefined
    : useNativeCaption

const CaptionOwner = createContext<string | undefined>(undefined)

// An opaque child can render either an icon or a caption. Keep the localized
// icon fallback until a mounted label supplies the action's visible name.
export function NativePressLabel({
  children,
}: {
  children: ReactElement<{ 'aria-label'?: string }>
}) {
  const id = useId()
  const name = useNativeControlLabel(id)
  return createElement(
    CaptionOwner,
    { value: id },
    name ? cloneElement(children, { 'aria-label': name }) : children
  )
}

export function useNativePressCaption(text?: string) {
  const id = useContext(CaptionOwner)
  useLayoutEffect(() => {
    if (id && text && /[\p{L}\p{N}]/u.test(text))
      return registerNativeControlLabel(id, text)
  }, [id, text])
}
