export let observeFieldsets: (
  frame: unknown,
  setFieldsetDisabled: (disabled: boolean) => void
) => (() => void) | undefined

export let focusRadio: (frame: unknown) => void

export function bindRadioGroup(host: {
  observeFieldsets: typeof observeFieldsets
  focusRadio: typeof focusRadio
}) {
  ;({ observeFieldsets, focusRadio } = host)
}
