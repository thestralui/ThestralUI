import type { ReactNode } from 'react'

type Props = Record<string, unknown>
type Change = (next: string, previous: string) => void
export function menuConventions(name?: string):
  | {
      reverseDropdown: boolean
      radio: boolean
      choice(
        props: Props,
        value: unknown,
        change?: Change
      ): {
        value: unknown
        shouldDismissMenuOnSelect: boolean
        onSelect: () => void
      }
      trigger(forwarded: Props, child: ReactNode): void
      root(direction?: 'ltr' | 'rtl'): {
        style: {
          direction: 'ltr' | 'rtl' | undefined
        }
      }
    }
  | undefined

export function usesSystemMenuView(name?: string): boolean
