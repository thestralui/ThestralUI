export let doesRootSchemeMatchSystem: (scheme: 'light' | 'dark' | undefined) => boolean

export function bindDoesRootSchemeMatchSystem(host: {
  doesRootSchemeMatchSystem: typeof doesRootSchemeMatchSystem
}) {
  ;({ doesRootSchemeMatchSystem } = host)
}
