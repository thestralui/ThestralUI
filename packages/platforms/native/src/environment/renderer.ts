type Renderer = { fabric: boolean; nativeAnimated: boolean }
let current: Renderer | undefined

// The responder API and Animated consult different host capabilities. Do not
// enable the native animation graph for a host that only supplies responders.
export function renderer(realm: object): Renderer {
  const host = realm as {
    nativeFabricUIManager?: unknown
    __nativeFabricUIManager?: unknown
  }
  return (current ??= {
    fabric: !!host.nativeFabricUIManager,
    nativeAnimated: !!host.__nativeFabricUIManager,
  })
}
