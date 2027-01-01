import { observeLabel, disableLabel } from '../../../runtime/ports/label'
import { useComposedRefs } from '../../../runtime/refs'
import {
  isWeb as runtimeIsWeb,
  useIsomorphicLayoutEffect,
} from '../../../runtime/environment'
import { createContext } from '../../../hooks/create-context'
import { useFocusFocusable } from '../../../runtime/overlay/registry'
import { SizableText } from '../text'
import type { GetProps } from '../../../styling/types/types'
import { createStyledHOC as styledHOC } from '../../../styling/createStyledHOC'
import { styled } from '../../../styling/styled'
import { useNativeHost } from '../../../runtime/ports/control-labels'
import * as React from 'react'

const isWeb = process.env.THESTRALUI_TARGET === 'web' || runtimeIsWeb

const NAME = 'Label'

type LabelContextValue = {
  id?: string
  controlRef: React.MutableRefObject<React.ComponentRef<'span'> | null>
}

const [LabelProvider, useLabelContextImpl] = createContext<LabelContextValue>(NAME, {
  id: undefined,
  controlRef: { current: null },
})

// Unstyled Label frame: structural layout (label element, flex alignment,
// selection/cursor resets) + the size mechanism (size-derived font) only. The
// theme text color + the press color feedback live in the thestralui skin
// (label.skin.tsx).
export const LabelFrame = /* @__PURE__ */ styled(SizableText, {
  displayName: 'Label',
  render: 'label',
  backgroundColor: 'transparent',
  display: isWeb ? 'inline-block' : 'flex',
  ...(!isWeb && { minWidth: 0, flexShrink: 1 }),
  alignItems: 'center',
  userSelect: 'none',
  cursor: 'default',
})

export type LabelProps = GetProps<typeof LabelFrame> & {
  htmlFor?: string
}

// The DOM associates labels directly. Keep native caption state and both
// native registry subscriptions out of browser builds.
const useCaption = isWeb ? () => undefined : useNativeCaption

function useNativeCaption(props: LabelProps, htmlFor?: string, externalId?: string) {
  const { labels } = useNativeHost()
  const [rendered, setRendered] = React.useState<{
    children: React.ReactNode
    text: string
  }>()
  const caption =
    props['aria-label'] ??
    props.accessibilityLabel ??
    (typeof props.children === 'string' || typeof props.children === 'number'
      ? String(props.children)
      : rendered?.children === props.children
        ? rendered?.text
        : undefined)
  useIsomorphicLayoutEffect(() => {
    if (htmlFor && caption) return labels.register(htmlFor, caption)
  }, [labels, htmlFor, caption])
  useIsomorphicLayoutEffect(() => {
    if (externalId && caption)
      return labels.register('aria-labelledby:' + externalId, caption)
  }, [labels, externalId, caption])

  return setRendered
}

export const Label = /*#__PURE__*/ styledHOC(LabelFrame, function Label(props, outerRef) {
  const focusFocusable = useFocusFocusable()
  const { htmlFor: explicitTarget, id: idProp, ...labelProps } = props
  const controlRef = React.useRef<React.ComponentRef<'span'> | null>(null)
  const ref = React.useRef<any>(null)
  const backupId = React.useId()
  const externalId = idProp ?? (!isWeb ? props.nativeID : undefined)
  const id = externalId ?? backupId
  let htmlFor = explicitTarget
  // Native hosts do not associate a label with its nested control.
  // Only the first labelable child owns the implicit association.
  if (!isWeb && !htmlFor && typeof props.children === 'object') {
    const visit = (children: React.ReactNode): React.ReactNode =>
      React.Children.map(children, (child) => {
        if (
          htmlFor ||
          !React.isValidElement<{ id?: string; children?: React.ReactNode }>(child)
        )
          return child
        if (child.type === React.Fragment)
          return React.cloneElement(child, {}, visit(child.props.children))
        const type = child.type as { staticConfig?: { displayName?: string } }
        const name = type.staticConfig?.displayName
        if (
          !name ||
          !['Checkbox', 'Switch', 'Input', 'TextArea', 'RadioGroupItem'].includes(name)
        )
          return child
        htmlFor = child.props.id ?? backupId + '-control'
        return child.props.id ? child : React.cloneElement(child, { id: htmlFor })
      })
    const children = visit(props.children)
    if (htmlFor) labelProps.children = children
  }
  const setRendered = useCaption(props, htmlFor, externalId)

  const disabled =
    props.disabled ||
    props.accessibilityState?.disabled ||
    props['aria-disabled'] === true
  // A slotted caption may attach or disappear without rendering Label again.
  const releaseCaption = React.useRef<(() => void) | undefined>(undefined)
  const attachCaption = React.useCallback(
    (node: unknown) => {
      releaseCaption.current?.()
      releaseCaption.current = undefined
      if (!node) return
      const caption = node as HTMLLabelElement
      const detach = htmlFor ? observeLabel(caption, controlRef, htmlFor, id) : undefined
      // Disabled labels still have a native default action on programmatic clicks.
      const enable = disabled ? disableLabel(caption) : undefined
      if (!detach && !enable) return
      releaseCaption.current = () => {
        detach?.()
        enable?.()
      }
    },
    [id, htmlFor, disabled]
  )
  const composedRefs = useComposedRefs(outerRef, ref, isWeb ? attachCaption : undefined)

  return (
    <LabelProvider id={id} controlRef={controlRef}>
      <LabelFrame
        key={isWeb ? undefined : htmlFor}
        id={id}
        htmlFor={htmlFor}
        {...(!isWeb && htmlFor && { accessibilityRole: 'text' as const })}
        {...labelProps}
        {...(!isWeb &&
          (htmlFor || externalId) &&
          typeof props.children !== 'string' &&
          typeof props.children !== 'number' && {
            onTextLayout: (event) => {
              const text = event.nativeEvent.lines
                .map((line) => line.text)
                .join('')
                .trim()
              setRendered?.((previous) =>
                previous && previous.children === props.children && previous.text === text
                  ? previous
                  : { children: props.children, text }
              )
              props.onTextLayout?.(event)
            },
          })}
        ref={composedRefs as any}
        onMouseDown={
          isWeb
            ? (event) => {
                props.onMouseDown?.(event)
                // prevent text selection when double clicking label
                const target = event.target as unknown as NonNullable<
                  React.ComponentRef<'span'>['parentElement']
                >
                if (
                  !event.defaultPrevented &&
                  event.detail > 1 &&
                  !target.closest?.('input,textarea,[contenteditable]') &&
                  props.userSelect !== 'text' &&
                  props.userSelect !== 'all'
                ) {
                  event.preventDefault()
                }
              }
            : props.onMouseDown
        }
        onPress={
          isWeb || htmlFor || props.onPress
            ? (event) => {
                if (!isWeb) {
                  props.onPress?.(event)
                  if (htmlFor && !event.defaultPrevented) focusFocusable(htmlFor)
                  return
                }

                const caption = ref.current as HTMLLabelElement | null
                const target = event.target as unknown as NonNullable<
                  React.ComponentRef<'span'>['parentElement']
                >
                const control = controlRef.current ?? caption?.control
                // React portals bubble through the component tree. Browser
                // label activation only originates in the label's own tree.
                if (event.currentTarget && !caption?.contains(target)) return
                if (control?.contains(target) || caption?.control?.contains(target))
                  return
                const interactive = target.closest?.(
                  'a[href], button, input, textarea, select, [contenteditable], [role="button"], [role="link"]'
                )
                if (
                  interactive &&
                  interactive !== caption &&
                  caption?.contains(interactive)
                )
                  return
                if (
                  disabled ||
                  control?.matches(':disabled,[aria-disabled="true"],[inert]')
                ) {
                  event.preventDefault()
                  return
                }
                props.onPress?.(event)
                if (
                  !control?.isConnected ||
                  event.defaultPrevented ||
                  caption?.control === control
                )
                  return
                // A registered custom host is not a labelable HTML element.
                // Suppress any unrelated native default and leave focus where
                // its own action (such as opening a dialog) puts it.
                event.preventDefault?.()
                control.focus()
                if (control.getAttribute('role') !== 'slider') control.click()
              }
            : undefined
        }
      />
    </LabelProvider>
  )
})

export const useLabelContext = (element?: React.ComponentRef<'span'> | null) => {
  const context = useLabelContextImpl('LabelConsumer')
  const { controlRef } = context

  React.useEffect(() => {
    if (!element) return
    controlRef.current = element
    return () => {
      if (controlRef.current === element) controlRef.current = null
    }
  }, [element, controlRef])

  return context.id
}
