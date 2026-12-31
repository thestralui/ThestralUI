import type { SafeAreaInsets } from '@thestralui/contracts/environment/insets'

export let useWindowStyles: (enabled: boolean) => void = () => {}

export let useLocalInsets: () => SafeAreaInsets | null | undefined

export function bindUseWindowStyles(host: {
  useWindowStyles: typeof useWindowStyles
  useLocalInsets: typeof useLocalInsets
}) {
  ;({ useWindowStyles, useLocalInsets } = host)
}
