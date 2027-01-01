'use client'

import { useLook } from '../../../behaviors/control-mode/use-look'
import { SameStyleRow } from './swipe-action-row.drawn'
import { SystemRow } from './swipe-action-row.system'
import type { SwipeActionRowProps } from './swipe-action-row.types'

export function SwipeActionRow(props: SwipeActionRowProps) {
  return useLook(props.native) ? <SystemRow {...props} /> : <SameStyleRow {...props} />
}
