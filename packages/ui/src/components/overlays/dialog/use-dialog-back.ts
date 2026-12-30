// Browser Escape handling belongs to Dismissable.
export let useDialogBack = function (
  _active: boolean,
  _setOpen: (open: boolean) => void,
  _cancelable = true
) {}

export function bindDialogBack(host: typeof useDialogBack) {
  useDialogBack = host
}
