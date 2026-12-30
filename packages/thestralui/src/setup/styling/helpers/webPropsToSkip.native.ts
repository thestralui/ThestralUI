import { isAndroid } from '../../constants/index'
import { webOnlyStylePropsText, webOnlyStylePropsView } from '../../properties/index'

// textOverflow is in webOnlyStylePropsText for web CSS, but on native we map
// textOverflow="ellipsis" to numberOfLines={1} + ellipsizeMode="tail" on Text.
// Handled specially in getSplitStyles.tsx so we exclude it from the skip list.
const webOnlyStylePropsTextWithoutTextOverflow: Omit<
  typeof webOnlyStylePropsText,
  'textOverflow'
> = { ...webOnlyStylePropsText }
Reflect.deleteProperty(webOnlyStylePropsTextWithoutTextOverflow, 'textOverflow')

// userSelect is in webOnlyStylePropsView for web CSS, but on native it is the
// authoring name for Text's selectable prop, mapped in getSplitStyles.tsx. the
// skip check runs before that mapping, so leaving it in the list dropped the prop
// on native with no error.
const webOnlyStylePropsViewWithoutUserSelect: Omit<
  typeof webOnlyStylePropsView,
  'userSelect'
> = { ...webOnlyStylePropsView }
Reflect.deleteProperty(webOnlyStylePropsViewWithoutUserSelect, 'userSelect')

// Attribute names are data in the native denylist. No DOM attributes are
// created or assigned when the native host is rendered.
const domAttributes = ['htmlFor', 'dangerouslySetInnerHTML'] as const

/**
 * Web-only props and event handlers that should be skipped on native
 */
export const webPropsToSkip = {
  ...webOnlyStylePropsViewWithoutUserSelect,
  ...webOnlyStylePropsTextWithoutTextOverflow,

  // Web-only event handlers
  onClick: 1,
  onDoubleClick: 1,
  onContextMenu: 1,
  onMouseEnter: 1,
  onMouseLeave: 1,
  onMouseMove: 1,
  onMouseOver: 1,
  onMouseOut: 1,
  onMouseDown: 1,
  onMouseUp: 1,
  onWheel: 1,
  // React Native Android dispatches hardware key events on View hosts.
  ...(!isAndroid && { onKeyDown: 1 }),
  onKeyUp: 1,
  onKeyPress: 1,
  onPointerDown: 1,
  onPointerMove: 1,
  onPointerUp: 1,
  onPointerCancel: 1,
  onPointerEnter: 1,
  onPointerLeave: 1,
  onDrag: 1,
  onDragStart: 1,
  onDragEnd: 1,
  onDragEnter: 1,
  onDragLeave: 1,
  onDragOver: 1,
  onDrop: 1,
  onChange: 1,
  onInput: 1,
  onBeforeInput: 1,
  onCopy: 1,
  onCut: 1,
  onPaste: 1,

  ...(Object.fromEntries(domAttributes.map((name) => [name, 1])) as Record<
    (typeof domAttributes)[number],
    number
  >),
}
