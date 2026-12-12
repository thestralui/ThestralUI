import { createContext, useMemo, useState } from 'react'
import { Platform, type View } from 'react-native'
import type { GlassBackdropProps } from './GlassBackdrop'
import { loadGlassModules } from './nativeModules'

const { BlurTargetView } = loadGlassModules()
export const BlurTargetContext = createContext<{ current: View } | undefined>(undefined)

export function GlassBackdrop({ content, children }: GlassBackdropProps) {
  const [host, setHost] = useState<View | null>(null)
  const target = useMemo(() => (host ? { current: host } : undefined), [host])
  if (!BlurTargetView || Platform.OS !== 'android' || Number(Platform.Version) < 31)
    return (
      <>
        {content}
        {children}
      </>
    )
  return (
    <>
      <BlurTargetView ref={setHost} style={{ flex: 1 }}>
        {content}
      </BlurTargetView>
      <BlurTargetContext.Provider value={target}>{children}</BlurTargetContext.Provider>
    </>
  )
}
