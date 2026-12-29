export let androidMediaSize = function androidMediaSize(
  _value: unknown,
  _frame: Record<string, unknown>
): { size: number; origin: number } | undefined {
  return undefined
}

export function bindAndroidMediaSizeHost(hosts: {
  androidMediaSize: typeof androidMediaSize
}) {
  ;({ androidMediaSize } = hosts)
}
