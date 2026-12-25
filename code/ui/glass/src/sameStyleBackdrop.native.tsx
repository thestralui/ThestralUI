import { createContext, useMemo, useState } from 'react'
import type { View as NativeView } from 'react-native'
import { View } from '@thestralui/core'
import type { GlassBackdropProps } from './GlassBackdrop'
import { getNativeCapabilities } from '@thestralui/constants'
import { loadStyleEffects } from './sameStyleEffects.native'

export const BlurTargetContext = createContext<
  { current: NativeView } | null | undefined
>(undefined)

export function GlassBackdrop({ content, children }: GlassBackdropProps) {
  const { BlurTargetView } = loadStyleEffects()
  const [host, setHost] = useState<NativeView | null>(null)
  const target = useMemo(() => (host ? { current: host } : null), [host])
  if (
    !BlurTargetView ||
    getNativeCapabilities().platform !== 'android' ||
    getNativeCapabilities().version < 31
  )
    return (
      <>
        <View flex={1}>{content}</View>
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
