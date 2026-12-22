import { withStaticProperties } from '@thestralui/helpers'
import { nativeControlView, controlText } from '@thestralui/native'
import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  type ReactNode,
} from 'react'

const Hint = createContext('')
type Parts = { children?: ReactNode; 'aria-label'?: string }
const Host = nativeControlView('Tooltip')

function Content(_props: Parts) {
  return null
}
function Trigger({ children, 'aria-label': label }: Parts) {
  const hint = useContext(Hint)
  const text = label || hint
  if (!text) return <>{children}</>
  return (
    <Host text={text}>
      {Children.map(children, (child) =>
        isValidElement<{ accessibilityHint?: string }>(child)
          ? cloneElement(child, {
              accessibilityHint: child.props.accessibilityHint ?? text,
            })
          : child
      )}
    </Host>
  )
}
function Root({ children }: Parts) {
  let hint = ''
  Children.forEach(children, (child) => {
    if (isValidElement<Parts>(child) && child.type === Content)
      hint = controlText(child.props.children)
  })
  return <Hint.Provider value={hint}>{children}</Hint.Provider>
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
  Arrow: Content,
  Close: Content,
})
