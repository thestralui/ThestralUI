export let getStyleNonce: () => string

export function bindRequestStore(host: { getStyleNonce: typeof getStyleNonce }) {
  ;({ getStyleNonce } = host)
}
