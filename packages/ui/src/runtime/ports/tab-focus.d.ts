import type { ComponentRef } from 'react'

export function syncTabStop(host: unknown): void
export function tabList(
  current: NonNullable<ReturnType<ComponentRef<'span'>['querySelector']>>
):
  | {
      vertical: boolean
      order(dir?: string):
        | {
            count: number
            index: number
            preceding: number
            rtl: boolean
            focus: (target: number) => void
          }
        | undefined
    }
  | undefined
