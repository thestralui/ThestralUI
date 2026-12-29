import type { Rect } from '@thestralui/contracts/overlay/positioning'
import type { ComputePositionReturn } from '@floating-ui/react-native'
import type { RefObject } from 'react'

export const autoUpdate = () => {}
export const getOverflowAncestors = () => []

export * from '@floating-ui/react-native'

// The platform-independent Floating UI types leave these hosts unspecified.
// Native floating nodes measure in their parent, while anchors can also be virtual.
type Measure = (x: number, y: number, width: number, height: number) => void
export type FloatingElement = { measure(callback: Measure): void }
export type ReferenceElement =
  | (FloatingElement & { measureInWindow(callback: Measure): void })
  | { getBoundingClientRect(): Rect }
export type Boundary = 'clippingAncestors' | FloatingElement | FloatingElement[] | Rect

export const platform = null

export declare type UseFloatingReturn = Data & {
  update: () => void
  offsetParent: (node: any) => void
  floating: (node: any) => void
  reference: (node: any) => void
  refs: {
    reference: RefObject<any>
    floating: RefObject<any>
    offsetParent: RefObject<any>
    setReference: (node: any) => void
    setFloating: (node: any) => void
    setOffsetParent: (node: any) => void
  }
  elements: {
    reference: any
    floating: any
    offsetParent: any
  }
  scrollProps: {
    onScroll: (event: {
      nativeEvent: {
        contentOffset: {
          x: number
          y: number
        }
      }
    }) => void
    scrollEventThrottle: 16
  }
}

type Data = Omit<ComputePositionReturn, 'x' | 'y'> & {
  x: number | null
  y: number | null
}
