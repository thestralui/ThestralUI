import type { GetProps } from '../../../styling/types/types'
import type { ListItemBehaviorProps, ListItemFrame } from './list-item.parts'

export const getAccessoryRow: typeof import('./native-list-item.native').getAccessoryRow =
  () => undefined

export function getNativeListItemProps(
  _props: ListItemBehaviorProps,
  _host: GetProps<typeof ListItemFrame>
) {
  return undefined
}

export const useChoiceFrame: typeof import('./native-list-item.native').useChoiceFrame =
  () => undefined
