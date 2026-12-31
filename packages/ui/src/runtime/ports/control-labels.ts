import type { Focus } from '@thestralui/contracts/overlay/focus'
import type { BridgeOwner } from '@thestralui/contracts/system-ui/controls'
import type { ImageRequests } from './device-image-requests'
import {
  createContext,
  createElement,
  useContext,
  useLayoutEffect,
  useState,
  type ReactNode,
} from 'react'
import { checkedRuntime } from '../runtime'

type Labels = {
  register(id: string, text: string): () => void
  subscribe(id: string, update: () => void): () => void
  read(id: string): string | undefined
  dispose(): void
}
interface NativeHost {
  labels: Labels
  focus: Pick<Focus, 'registerFocusable' | 'unregisterFocusable' | 'focusFocusable'> & {
    dispose(): void
  }
  bridge: BridgeOwner
  readonly images: ImageRequests
}

export function createNativeHosts(create: (root: boolean) => NativeHost) {
  const Context = createContext<NativeHost | undefined>(undefined)
  const fallback = create(false)
  const active = new Set([fallback])
  function release(host: NativeHost) {
    if (!active.delete(host)) return
    host.bridge.dispose()
    host.focus.dispose()
    host.labels.dispose()
  }
  return {
    Context,
    fallback,
    create,
    mount(host: NativeHost) {
      active.add(host)
      return () => release(host)
    },
    dispose() {
      for (const host of active) release(host)
    },
  }
}

export function nativeHosts() {
  return checkedRuntime().nativeHosts as ReturnType<typeof createNativeHosts>
}

export function useNativeHost() {
  const hosts = nativeHosts()
  return useContext(hosts.Context) ?? hosts.fallback
}

export function NativeHostRoot({ children }: { children: ReactNode }) {
  const hosts = nativeHosts()
  const parent = useContext(hosts.Context)
  const [host] = useState(() => parent ?? hosts.create(true))
  useLayoutEffect(() => {
    if (!parent) return hosts.mount(host)
  }, [hosts, host, parent])
  return parent ? children : createElement(hosts.Context, { value: host }, children)
}
