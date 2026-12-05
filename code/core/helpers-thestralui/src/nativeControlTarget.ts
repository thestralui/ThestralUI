import type { ReactElement } from 'react'

export type NativeControlTarget = {
  minimum: number
  minimumFrame?: { minHeight: number; minWidth: number }
  host?: { render: ReactElement }
}

export const nativeControlTarget: NativeControlTarget = { minimum: 0 }
