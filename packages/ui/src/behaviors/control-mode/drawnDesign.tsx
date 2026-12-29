import { createContext, useContext, type PropsWithChildren } from 'react'
import { guardDrawnControl, type NativeControl } from '../../runtime/control-mode'

// Only the standalone same-style entry sets this context. Native hosts have
// no dependency on that entry, including when initialization fails.
const Design = createContext<'native' | 'same-style'>('native')
export function SameStyle({ children }: PropsWithChildren) {
  return <Design.Provider value="same-style">{children}</Design.Provider>
}
export function useDrawnControl(name: NativeControl, implementation: string) {
  return guardDrawnControl(name, implementation, useContext(Design))
}
