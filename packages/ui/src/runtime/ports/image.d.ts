import type { ElementType, ReactElement } from 'react'

type ImageLoad = {
  currentTarget: unknown
  nativeEvent: {
    source: {
      width: number
      height: number
      uri?: string
    }
  }
}
type ImageHost = {
  fitImage?(tag: number): Promise<void>
}
type Fit = (
  value: unknown,
  props: Record<string, unknown>
) =>
  | {
      size: number
      origin: number
    }
  | undefined
export function fitNativeImage<Load extends ImageLoad>(
  props: Record<string, unknown>,
  androidMediaSize: Fit,
  readHost: () => ImageHost | undefined,
  findNodeHandle: (node: Load['currentTarget']) => number | null | undefined
): void
export function createIntrinsicImage(
  View: ElementType
): (props: Record<string, unknown>) => ReactElement
