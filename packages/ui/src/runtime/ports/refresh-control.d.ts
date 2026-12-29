import type { ComponentProps, JSXElementConstructor, ReactElement } from 'react'
import type { Hosts } from '../../../../contracts/src/rendering/host'

type RefreshProps = ComponentProps<Hosts['RefreshControl']>
export function NativeRefreshControl(
  props: RefreshProps & {
    host: JSXElementConstructor<RefreshProps>
  }
): ReactElement
