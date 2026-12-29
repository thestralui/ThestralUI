import type { SafeAreaInsets } from '@thestralui/contracts/environment/insets'

export let expandSafeAreaValue: (
  key: string,
  direction?: unknown,
  insets?: SafeAreaInsets | null
) => Array<[string, string | number]> | undefined

export function bindResolveSafeArea(host: {
  expandSafeAreaValue: typeof expandSafeAreaValue
}) {
  ;({ expandSafeAreaValue } = host)
}
