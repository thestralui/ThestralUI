'use client'

import { isWeb } from '../../runtime/environment'
import { controlLabels } from '../../runtime/ports/control-labels'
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

/** Labels and controls can mount in either order and in separate subtrees. */
export function registerNativeControlLabel(id: string, text: string): () => void {
  return controlLabels.register(id, text)
}

function useNativeCaption(id?: string): string | undefined {
  const subscribe = useCallback(
    (update: () => void) => (id ? controlLabels.subscribe(id, update) : () => {}),
    [id]
  )
  const read = () => (id ? controlLabels.read(id) : undefined)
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
