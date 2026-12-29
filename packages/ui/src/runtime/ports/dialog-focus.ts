export let focusLeftDialog: (current: unknown, next: unknown) => boolean

export let containsDialogTrigger: (trigger: unknown, target: unknown) => boolean

export let returnDialogFocus: (host: unknown) => void

export function bindDialogFocus(host: {
  focusLeftDialog: typeof focusLeftDialog
  containsDialogTrigger: typeof containsDialogTrigger
  returnDialogFocus: typeof returnDialogFocus
}) {
  ;({ focusLeftDialog, containsDialogTrigger, returnDialogFocus } = host)
}
