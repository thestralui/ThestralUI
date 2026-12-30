export let openCrumbMenu: (
  container: React.ComponentRef<'div'>,
  last: boolean,
  dismiss: () => void
) => () => void

export let restoreCrumbFocus: (container: React.ComponentRef<'div'> | null) => void

export let crumbMenu: (origin: React.SyntheticEvent['target']) =>
  | {
      link(): (() => void) | undefined
      order(): { count: number; index: number; focus(index: number): void }
    }
  | undefined

export function bindBreadcrumbFocus(host: {
  openCrumbMenu: typeof openCrumbMenu
  restoreCrumbFocus: typeof restoreCrumbFocus
  crumbMenu: typeof crumbMenu
}) {
  ;({ openCrumbMenu, restoreCrumbFocus, crumbMenu } = host)
}
