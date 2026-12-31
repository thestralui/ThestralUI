export let usePointerEvents: (props: object, viewProps: object) => void = () => {}

export function bindPointerEvents(host: { usePointerEvents: typeof usePointerEvents }) {
  ;({ usePointerEvents } = host)
}
