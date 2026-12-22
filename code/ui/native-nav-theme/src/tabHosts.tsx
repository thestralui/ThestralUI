export type TabHosts = {
  bottomAccessory: boolean
  split: typeof import('react-native-screens/experimental').Split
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
