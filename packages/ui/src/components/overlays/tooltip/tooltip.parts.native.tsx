import { withStaticProperties } from '../../../styling/withStaticProperties'
import { Text } from '../../../styling/types/native-view'
import { controlLabel } from '../../../behaviors/accessibility/controlLabel'
import { createStyledContext } from '../../../styling/createStyledContext'
import {
  resolveControl,
  shouldRenderNativePlatform,
} from '../../../runtime/ports/control-mode'
import { nativeControlView, controlText } from '../../../styling/ports/native-controls'
import { Children, cloneElement, Fragment, isValidElement, type ReactNode } from 'react'
import type { TooltipProps } from './tooltip.parts'

const Hint = createStyledContext<{
  hint: string
  mode: 'default' | 'native' | 'hint' | 'silent'
}>(
  {
    hint: '',
    mode: 'default',
  },
  'Tooltip__'
)
type Parts = {
  scope?: string
  children?: ReactNode
  'aria-label'?: string
  testID?: string
}
const Host = nativeControlView('Tooltip')

function Content(_props: Parts) {
  return null
}
function Decoration() {
  return null
}
function Trigger({ scope, children, 'aria-label': label, testID }: Parts) {
  const { hint, mode } = Hint.useStyledContext(scope)
  const native = mode === 'native'
  const text = hint || label || ''
  if (process.env.NODE_ENV !== 'production' && native && !text) {
    console.warn(
      '[ThestralUI] Tooltip native needs text content or an aria-label. Keeping the trigger without a popup.'
    )
  }
  function withHint(content: ReactNode): ReactNode {
    return Children.map(content, (child) => {
      if (typeof child === 'string' || typeof child === 'number')
        return <Text accessibilityHint={text || undefined}>{child}</Text>
      if (
        !isValidElement<{
          children?: ReactNode
          accessibilityHint?: string
          accessibilityLabel?: string
          'aria-label'?: string
        }>(child)
      )
        return child
      const props = child.props as {
        accessible?: boolean
        role?: string
        accessibilityRole?: string
        onPress?: unknown
      }
      if (
        child.type === Fragment ||
        (child.props.children &&
          !props.accessible &&
          !props.role &&
          !props.accessibilityRole &&
          !props.onPress &&
          !child.props['aria-label'] &&
          !child.props.accessibilityLabel &&
          Children.toArray(child.props.children).every((part) => isValidElement(part)))
      )
        return cloneElement(child, undefined, withHint(child.props.children))
      return text
        ? cloneElement(child, {
            accessibilityHint: child.props.accessibilityHint ?? text,
            ...(label &&
              !child.props['aria-label'] &&
              !child.props.accessibilityLabel && { 'aria-label': label }),
          })
        : child
    })
  }
  const target = withHint(children)
  return mode !== 'hint' && resolveControl('Tooltip').kind !== 'unavailable' ? (
    <Host
      text={mode === 'silent' ? '' : text}
      testID={testID}
      style={native || mode === 'silent' ? { maxWidth: '100%' } : undefined}
    >
      {target}
    </Host>
  ) : (
    <>{target}</>
  )
}
function Root(props: TooltipProps & { contentProps?: object; size?: number }) {
  const { children } = props
  const platform = shouldRenderNativePlatform(props.native)
  const requested = platform === 'android' || platform === 'ios'
  const custom =
    props.open != null ||
    props.onOpenChange ||
    props.delay != null ||
    props.restMs != null ||
    props.placement != null ||
    props.offset != null ||
    props.focus != null ||
    props.groupId != null ||
    props.allowFlip != null ||
    props.stayInFrame != null ||
    props.resize != null ||
    props.strategy != null ||
    props.passThrough != null ||
    props.disableRTL != null ||
    props.disableAutoCloseOnScroll != null ||
    props.contentProps != null ||
    props.size != null
  let hint = ''
  let emptyContent = false
  let customContent = false
  function read(parts: ReactNode) {
    Children.forEach(parts, (child) => {
      if (!isValidElement<Parts>(child)) return
      if (child.type === Fragment) read(child.props.children)
      else if (
        child.type === Content &&
        (!child.props.scope || child.props.scope === props.scope)
      ) {
        const content = child.props.children
        const text = requested && !custom ? controlLabel(content) : undefined
        hint = text ?? controlText(content)
        // A text wrapper can stay mounted while its label clears. A standalone
        // graphic with no children still needs the custom-content fallback.
        emptyContent =
          !hint && (!isValidElement<Parts>(content) || 'children' in content.props)
        customContent =
          (!text && !emptyContent) ||
          Object.keys(child.props).some((name) => name !== 'children' && name !== 'scope')
      } else if (
        child.type !== Root &&
        child.type !== Trigger &&
        child.type !== Content &&
        child.type !== Decoration &&
        child.props.children
      )
        read(child.props.children)
    })
  }
  read(children)
  if (
    process.env.NODE_ENV !== 'production' &&
    requested &&
    (custom || customContent || props.zIndex != null)
  ) {
    console.warn(
      '[ThestralUI] Tooltip native supports plain text with system visibility, timing and placement. Using only the accessibility hint for custom options.'
    )
  }
  // Existing mobile tooltips already use the system interaction. An explicit
  // request adds platform selection and stricter text-only validation.
  // An empty label or custom stacking level silences the callout. Keep the
  // same host so the trigger retains focus and uncontrolled input values.
  const mode =
    props.native == null && !requested
      ? 'default'
      : requested && !custom && !customContent
        ? props.zIndex == null && !emptyContent
          ? 'native'
          : 'silent'
        : 'hint'
  return (
    <Hint.Provider scope={props.scope} hint={hint} mode={mode}>
      {children}
    </Hint.Provider>
  )
}
export function TooltipGroup({ children }: Parts) {
  return <>{children}</>
}
export function closeOpenTooltips() {
  // The platform owns pointer and long-press tooltip dismissal.
}
export const Tooltip = withStaticProperties(Root, {
  Anchor: TooltipGroup,
  Trigger,
  Content,
  Arrow: Decoration,
  Close: Decoration,
})
