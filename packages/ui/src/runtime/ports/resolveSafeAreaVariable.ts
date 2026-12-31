export let resolveSafeAreaVariable: (name: string) => string | number | undefined

export let subscribeToSafeArea: (listener: () => void) => (() => void) | undefined = () =>
  undefined

export function bindResolveSafeAreaVariable(host: {
  resolveSafeAreaVariable: typeof resolveSafeAreaVariable
  subscribeToSafeArea: typeof subscribeToSafeArea
}) {
  ;({ resolveSafeAreaVariable, subscribeToSafeArea } = host)
}
