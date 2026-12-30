import type { ReactElement, Ref } from 'react'

export type SystemLabelProps = {
  text: string
  typography?: 'body' | 'badge' | 'link' | 'bodyLarge'
  href?: string
  dark?: boolean
  accessible?: boolean
  heading?: boolean
  accessibilityLabel?: string
  nativeID?: string
  testID?: string
  ref?: Ref<any>
  style?: unknown
  onLayout?: (event: any) => void
}

export let SystemLabel = function SystemLabel(
  _props: SystemLabelProps
): ReactElement | null {
  return null
}

export function bindSystemLabelHost(hosts: { SystemLabel: typeof SystemLabel }) {
  ;({ SystemLabel } = hosts)
}
