import type { SafeAreaInsets } from '../../../../contracts/src/environment/insets'

export function expandSafeAreaValue(
  key: string,
  direction?: unknown,
  insets?: SafeAreaInsets | null
): Array<[string, string | number]> | undefined
