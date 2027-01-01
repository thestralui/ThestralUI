import type { ComponentProps, ComponentRef, ComponentType } from 'react'

// Resolve the consumer's File type without requiring DOM globals on a phone.
export type BrowserFile =
  ComponentRef<'input'> extends {
    files: ArrayLike<infer F> | null
  }
    ? F
    : never

export type PickedAsset = {
  id: string
  name: string
  mimeType: string | null
  bytes: number | null
  kind: 'image' | 'video' | 'file'
  width?: number
  height?: number
  durationMs?: number
} & ({ source: 'web'; file: BrowserFile } | { source: 'device'; uri: string })

export type PickError = {
  code: 'unavailable' | 'denied' | 'type' | 'size' | 'count' | 'read'
  name?: string
}
export type PickResult =
  | { status: 'cancelled' }
  | { status: 'error'; error: PickError }
  | { status: 'picked'; assets: readonly PickedAsset[] }
export type Choose<R> = (request: R) => Promise<PickResult>
export type MediaRequest = { kind: 'image' | 'video' | 'both'; limit: number }
export type FileRequest = { types: readonly string[]; limit: number }

export type FileHost = {
  Input: ComponentType<
    Pick<
      ComponentProps<'input'>,
      | 'accept'
      | 'multiple'
      | 'disabled'
      | 'hidden'
      | 'id'
      | 'aria-label'
      | 'aria-invalid'
      | 'aria-labelledby'
      | 'aria-describedby'
    > & {
      bind: (element: { focus(): void; click(): void } | null) => void
      begin: (read: () => Promise<PickResult>) => boolean
      testID?: string
    }
  >
  listen: (
    node: unknown,
    hover: (active: boolean) => void,
    drop: (result: PickResult) => void
  ) => () => void
  containsFocus: (event: unknown) => boolean
  preview: (file: BrowserFile, update: (uri: string) => void) => () => void
}
