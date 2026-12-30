export let setElementProps: (node: unknown) => void

export function bindSetElementProps(host: { setElementProps: typeof setElementProps }) {
  ;({ setElementProps } = host)
}
