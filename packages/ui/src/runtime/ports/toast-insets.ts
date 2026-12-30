type WindowHost = {
  measureInWindow(
    read: (x: number, y: number, width: number, height: number) => void
  ): void
}

export let measureToastInset: (
  host: {
    current: WindowHost | null
  },
  generation: {
    current: number
  },
  portalToRoot: boolean | undefined,
  bottom: number,
  windowHeight: () => number,
  onInset: (inset: number) => void
) => void

export function bindToastInsets(host: { measureToastInset: typeof measureToastInset }) {
  ;({ measureToastInset } = host)
}
