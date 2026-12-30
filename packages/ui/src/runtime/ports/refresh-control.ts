import type { ComponentProps, JSXElementConstructor, ReactElement } from 'react'
import type { Hosts } from '@thestralui/contracts/rendering/host'

type RefreshProps = ComponentProps<Hosts['RefreshControl']>

export let NativeRefreshControl: (
  props: RefreshProps & {
    host: JSXElementConstructor<RefreshProps>
  }
) => ReactElement

export function bindRefreshControl(host: {
  NativeRefreshControl: typeof NativeRefreshControl
}) {
  ;({ NativeRefreshControl } = host)
}
