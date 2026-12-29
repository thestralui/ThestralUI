export type TabHosts = {
  bottomAccessory: boolean
  split: import('./screens.native').SplitHost
}

export function getTabHosts(): TabHosts | undefined {
  return undefined
}

export function SystemScrollContent({
  children,
}: {
  children: React.ReactElement
  avoidTabAccessory?: boolean
  minimumBottomInset?: number
}) {
  return children
}

export function SystemSplitContent({ children }: { children: React.ReactElement }) {
  return children
}
