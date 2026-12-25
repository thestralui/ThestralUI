import type { GetProps } from '@thestralui/web'
import type { ListItemBehaviorProps, ListItemFrame } from './ListItem'

export const accessoryRow: typeof import('./nativeListItem.native').accessoryRow =
  undefined

export function getNativeListItemProps(
  _props: ListItemBehaviorProps,
  _host: GetProps<typeof ListItemFrame>
) {
  return undefined
}

export const useChoiceFrame: typeof import('./nativeListItem.native').useChoiceFrame =
  () => undefined
