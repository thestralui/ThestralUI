import type { ComponentRef } from 'react'
type Layer = ComponentRef<'span'>
type Owner = Layer['ownerDocument']
type Listener = () => void

export function layerHost(value: unknown): Layer | null
export function layerOwner(node: Layer | null): Owner | undefined
export function activeLayers(): Layer[]
export function getDismissableLayerCount(): number
export function subscribeToLayerChanges(listener: Listener): () => void
export function observeLayers(doc: Owner, update: Listener): () => void
export function layersAbove(node: Layer | null): number
export function registerLayer(node: Layer, order: number): () => void
export function registerBranch(node: Layer, branches?: Set<Layer>): () => void
export function isBranch(target: Layer, branches?: ReadonlySet<Layer>): boolean
export function isTopLayer(node: Layer): boolean
export function pointerLayer(
  node: Layer | null
): { highest: Layer; enabled: boolean } | undefined
export function makeInert(node: Layer, highest: Layer): (() => void) | undefined
export function disableOutside(node: Layer): () => void
export function observePointerLayer(doc: Owner, update: Listener): () => void
export function consumeEscapeRelease(node: Layer | null): void
export function observePointerOutside(
  doc: Owner,
  inside: { current: boolean },
  current: () => boolean,
  outside: (event: React.PointerEvent['nativeEvent']) => void
): (() => void) | undefined
export function observeFocusOutside(
  node: Layer,
  inside: { current: boolean },
  outside: (event: React.FocusEvent['nativeEvent']) => void
): () => void
export function dispatchDiscrete<E extends CustomEvent>(
  flush: (dispatch: () => void) => void,
  target: E['target'],
  event: E
): void
