import {
  getNativeCapabilities,
  resolveControl,
} from '../../../runtime/ports/control-mode'
import { MaterialIconButton } from '../navigation-tabs/material-navigation'
import { NavigationItemButton } from '../navigation-stack/navigation-typography'
import type { NavigationAction } from '../navigation-stack/stack-types'

export function NavigationHeaderCircle(
  props: NonNullable<NavigationAction['symbolGlass']> & { action: NavigationAction }
) {
  if (resolveControl('NavigationHeaderCircle').kind !== 'native') return null
  return getNativeCapabilities().platform === 'android' ? (
    <MaterialIconButton kind="circle" diameter={props.diameter} action={props.action} />
  ) : (
    <NavigationItemButton {...props} />
  )
}
