'use client'

import { isWeb } from '../../runtime/environment'
import { nativeHosts, useNativeHost } from '../../runtime/ports/control-labels'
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
  return nativeHosts().fallback.labels.register(id, text)
}

function useNativeCaption(id?: string): string | undefined {
  const { labels } = useNativeHost()
  const subscribe = useCallback(
    (update: () => void) => (id ? labels.subscribe(id, update) : () => {}),
    [labels, id]
  )
  const read = () => (id ? labels.read(id) : undefined)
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

function usePressCaption(text?: string) {
  const { labels } = useNativeHost()
  const id = useContext(CaptionOwner)
  useLayoutEffect(() => {
    if (id && text && /[\p{L}\p{N}]/u.test(text)) return labels.register(id, text)
  }, [labels, id, text])
}

export const useNativePressCaption =
  process.env.THESTRALUI_TARGET === 'native' ? usePressCaption : (_text?: string) => {}
