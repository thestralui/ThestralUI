export let appleKeyboard: () => boolean

export function bindKeyboardLayout(host: { appleKeyboard: typeof appleKeyboard }) {
  ;({ appleKeyboard } = host)
}
