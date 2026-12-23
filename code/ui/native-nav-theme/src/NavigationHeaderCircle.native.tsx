import { getNativeCapabilities, resolveControl } from '@thestralui/web'
import { MaterialIconButton } from './materialNavigation'
import { NavigationItemButton } from './navigationTypography'
import type { NavigationAction } from './stackTypes'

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
