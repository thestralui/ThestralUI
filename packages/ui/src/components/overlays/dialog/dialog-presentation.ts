export function dialogDetent(
  _height: unknown
): { type: 'percent'; value: number }[] | undefined {
  return undefined
}

export const dialogTitleStyle = () => ({})
export const dialogContentInset = {}
export const dialogSystemTitle: typeof import('./dialog-presentation.native').dialogSystemTitle =
  () => undefined

export const dialogViewport: typeof import('./dialog-presentation.native').dialogViewport =
  (children) => children

export function useDialogInsets() {
  return {}
}

export const dialogTitleText = (_children: React.ReactNode): string => ''

export const NativePortalHost: typeof import('./dialog-presentation.native').NativePortalHost =
  () => null
