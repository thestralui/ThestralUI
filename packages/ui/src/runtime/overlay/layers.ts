import type { ComponentRef } from 'react'
type Layer = ComponentRef<'span'>
type Owner = Layer['ownerDocument']
type Listener = () => void

export let layerHost: (value: unknown) => Layer | null

export let layerOwner: (node: Layer | null) => Owner | undefined

export let activeLayers: () => Layer[]

// No layer can have registered before the first provider mounts.
export let getDismissableLayerCount = () => 0

export let subscribeToLayerChanges: (listener: Listener) => () => void

export let observeLayers: (doc: Owner, update: Listener) => () => void

export let layersAbove: (node: Layer | null) => number

export let registerLayer: (node: Layer, order: number) => () => void

export let registerBranch: (node: Layer, branches?: Set<Layer>) => () => void

export let isBranch: (target: Layer, branches?: ReadonlySet<Layer>) => boolean

export let isTopLayer: (node: Layer) => boolean

export let pointerLayer: (
  node: Layer | null
) => { highest: Layer; enabled: boolean } | undefined

export let makeInert: (node: Layer, highest: Layer) => (() => void) | undefined

export let disableOutside: (node: Layer) => () => void

export let observePointerLayer: (doc: Owner, update: Listener) => () => void

export let consumeEscapeRelease: (node: Layer | null) => void

export let observePointerOutside: (
  doc: Owner,
  inside: { current: boolean },
  current: () => boolean,
  outside: (event: React.PointerEvent['nativeEvent']) => void
) => (() => void) | undefined

export let observeFocusOutside: (
  node: Layer,
  inside: { current: boolean },
  outside: (event: React.FocusEvent['nativeEvent']) => void
) => () => void

export let dispatchDiscrete: <E extends CustomEvent>(
  flush: (dispatch: () => void) => void,
  target: E['target'],
  event: E
) => void

export function bindRuntimeOverlayLayers(host: {
  layerHost: typeof layerHost
  layerOwner: typeof layerOwner
  activeLayers: typeof activeLayers
  getDismissableLayerCount: typeof getDismissableLayerCount
  subscribeToLayerChanges: typeof subscribeToLayerChanges
  observeLayers: typeof observeLayers
  layersAbove: typeof layersAbove
  registerLayer: typeof registerLayer
  registerBranch: typeof registerBranch
  isBranch: typeof isBranch
  isTopLayer: typeof isTopLayer
  pointerLayer: typeof pointerLayer
  makeInert: typeof makeInert
  disableOutside: typeof disableOutside
  observePointerLayer: typeof observePointerLayer
  consumeEscapeRelease: typeof consumeEscapeRelease
  observePointerOutside: typeof observePointerOutside
  observeFocusOutside: typeof observeFocusOutside
  dispatchDiscrete: typeof dispatchDiscrete
}) {
  ;({
    layerHost,
    layerOwner,
    activeLayers,
    getDismissableLayerCount,
    subscribeToLayerChanges,
    observeLayers,
    layersAbove,
    registerLayer,
    registerBranch,
    isBranch,
    isTopLayer,
    pointerLayer,
    makeInert,
    disableOutside,
    observePointerLayer,
    consumeEscapeRelease,
    observePointerOutside,
    observeFocusOutside,
    dispatchDiscrete,
  } = host)
}
