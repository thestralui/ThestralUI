import type { ComponentType } from 'react'
import type { InkViewProps } from '@thestralui/contracts/rendering/ink'

export let inkView: () => ComponentType<InkViewProps> | undefined
export function bindInk(view: typeof inkView) {
  inkView = view
}
