export let webPressKeys: <Event>(
  props: Record<string, unknown>,
  role: string,
  pressIn?: (event: Event) => void,
  pressOut?: (event: Event) => void
) => void

export function bindWebPressKeys(host: { webPressKeys: typeof webPressKeys }) {
  ;({ webPressKeys } = host)
}
