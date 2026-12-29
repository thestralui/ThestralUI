import { SameStyle } from '../../../behaviors/control-mode/drawnDesign'
import * as menus from './drawn-interaction-menu'
import type { ContextMenuProps, EditMenuProps } from './interaction-types'
export function ContextMenu(props: ContextMenuProps) {
  return (
    <SameStyle>
      <menus.ContextMenu key={props.testID} {...props} />
    </SameStyle>
  )
}
export function EditMenu(props: EditMenuProps) {
  return (
    <SameStyle>
      <menus.EditMenu key={props.testID} {...props} />
    </SameStyle>
  )
}
