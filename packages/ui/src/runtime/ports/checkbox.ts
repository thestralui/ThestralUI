export let setIndeterminate: (host: unknown, value: boolean) => void

export function bindCheckbox(host: { setIndeterminate: typeof setIndeterminate }) {
  ;({ setIndeterminate } = host)
}
