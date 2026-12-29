import { useMemo, type PropsWithChildren } from 'react'
import {
  NavigationStackProvider as HostProvider,
  type NavigationStackHosts as StackBindings,
} from '../../../../packages/ui/src/components/navigation/navigation-stack/stack-hosts'
import { createStackAdapter, type ExpoStackHosts } from './stackRouter'

export { useStackHosts } from '../../../../packages/ui/src/components/navigation/navigation-stack/stack-hosts'

// The adapter supplies the close button. Infer the app's other symbols from
// its Button and require both menu slots to accept the same names.
type NativeHosts = ExpoStackHosts<'xmark'>
export type NavigationStackHosts<Hosts extends NativeHosts = NativeHosts> =
  | StackBindings
  | (Hosts & ExpoStackHosts<StackSymbol<Hosts>>)

type StackSymbol<Hosts extends NativeHosts> = Extract<
  React.ComponentProps<Hosts['Stack']['Toolbar']['Button']>['icon'],
  string
>

// Route components are keyed by component identity. Rebuilding the adapter on an
// unrelated provider render would unmount the navigator and discard its history.
export function NavigationStackProvider<Hosts extends NativeHosts>({
  value,
  children,
}: PropsWithChildren<{ value: NavigationStackHosts<Hosts> | null }>) {
  const hosts = useMemo(
    () =>
      value && !('Navigator' in value)
        ? createStackAdapter<StackSymbol<Hosts>>(value)
        : value,
    [value]
  )
  return <HostProvider value={hosts}>{children}</HostProvider>
}
