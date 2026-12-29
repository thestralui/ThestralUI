export let isDevTools: boolean

export function bindIsDevTools(host: { isDevTools: typeof isDevTools }) {
  ;({ isDevTools } = host)
}
