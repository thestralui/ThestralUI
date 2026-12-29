export let SafeAreaTracker: () => null

export function bindSafeAreaTracker(host: { SafeAreaTracker: typeof SafeAreaTracker }) {
  ;({ SafeAreaTracker } = host)
}
