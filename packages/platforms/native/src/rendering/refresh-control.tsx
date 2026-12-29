import type { ComponentProps, JSXElementConstructor } from 'react'
import type { Hosts } from '../../../../contracts/src/rendering/host'

type RefreshProps = ComponentProps<Hosts['RefreshControl']>

export function NativeRefreshControl({
  host: RefreshControl,
  ...props
}: RefreshProps & { host: JSXElementConstructor<RefreshProps> }) {
  // ScrollView adds its own style to the element as it lays out the control.
  return <RefreshControl {...props} />
}
