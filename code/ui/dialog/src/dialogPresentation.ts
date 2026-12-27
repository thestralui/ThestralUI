export function dialogDetent(
  _height: unknown
): { type: 'percent'; value: number }[] | undefined {
  return undefined
}

export const dialogTitleStyle = {}
export const dialogContentInset = {}
export const dialogSystemTitle: typeof import('./dialogPresentation.native').dialogSystemTitle =
  () => undefined

export const dialogViewport: typeof import('./dialogPresentation.native').dialogViewport =
  (children) => children

export function useDialogInsets() {
  return {}
}

export const dialogTitleText = (_children: React.ReactNode): string => ''

export const NativePortalHost: typeof import('./dialogPresentation.native').NativePortalHost =
  () => null
