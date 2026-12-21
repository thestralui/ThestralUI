import { Platform } from 'react-native'

type MaterialSettings = {
  isTransparencyReduced?: () => boolean
  addListener: (
    name: 'transparencyChanged',
    listener: (event: { reduced: boolean }) => void
  ) => { remove: () => void }
}

// React Native only implements its transparency setting on Apple platforms.
const material: MaterialSettings | undefined =
  Platform.OS === 'android'
    ? (globalThis as any).expo?.modules?.ThestralMaterial
    : undefined

export function observeMaterialTransparency(receive: (value: boolean) => void) {
  if (!material?.isTransparencyReduced) return
  // Events already queued on the JS thread can outlive their Android window.
  // Never let an old listener change the policy of a newly mounted surface.
  let active = true
  const subscription = material.addListener('transparencyChanged', ({ reduced }) => {
    if (active) receive(reduced)
  })
  receive(material.isTransparencyReduced())
  return () => {
    active = false
    subscription.remove()
  }
}
