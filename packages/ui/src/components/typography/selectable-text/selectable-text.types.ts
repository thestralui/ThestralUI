import type { SystemTextProps } from '../../overlays/menu/interaction-types'
export type SelectableTextProps = Omit<SystemTextProps, 'children' | 'render'> & {
  children: string
}
