import { useComposedRefs } from '@thestralui/compose-refs'
import { isWeb as runtimeIsWeb, useIsomorphicLayoutEffect } from '@thestralui/constants'
import { createContext } from '@thestralui/create-context'
import { focusFocusable } from '@thestralui/focusable'
import { SizableText } from '@thestralui/text'
import type { GetProps } from '@thestralui/web'
import { createStyledHOC as styledHOC, styled } from '@thestralui/web'
import { registerNativeControlLabel } from '@thestralui/web/internal-runtime'
import * as React from 'react'

const isWeb = process.env.THESTRALUI_TARGET === 'web' || runtimeIsWeb

const NAME = 'Label'

type LabelContextValue = {
  id?: string
  controlRef: React.MutableRefObject<HTMLElement | null>
}

const [LabelProvider, useLabelContextImpl] = createContext<LabelContextValue>(NAME, {
  id: undefined,
  controlRef: { current: null },
})

// Unstyled Label frame: structural layout (label element, flex alignment,
// selection/cursor resets) + the size mechanism (size-derived font) only. The
// theme text color + the press color feedback live in the thestralui skin
// (code/ui/thestralui/src/components/Label.tsx).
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
    if (htmlFor && caption) return registerNativeControlLabel(htmlFor, caption)
  }, [htmlFor, caption])
  useIsomorphicLayoutEffect(() => {
    if (externalId && caption)
      return registerNativeControlLabel('aria-labelledby:' + externalId, caption)
  }, [externalId, caption])

  return setRendered
}

export const Label = /*#__PURE__*/ styledHOC(LabelFrame, function Label(props, outerRef) {
  const { htmlFor: explicitTarget, id: idProp, ...labelProps } = props
  const controlRef = React.useRef<HTMLElement | null>(null)
  const ref = React.useRef<any>(null)
  const composedRefs = useComposedRefs(outerRef, ref)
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

  useIsomorphicLayoutEffect(() => {
    if (!isWeb || !htmlFor) return
    const root: Document | ShadowRoot = ref.current?.getRootNode() ?? document
    let owned: HTMLElement | null = null
    function detach() {
      if (!owned) return
      const rest = owned
        .getAttribute('aria-labelledby')
        ?.split(/\s+/)
        .filter((token) => token && token !== id)
      if (rest?.length) owned.setAttribute('aria-labelledby', rest.join(' '))
      else owned.removeAttribute('aria-labelledby')
      owned = null
    }
    function associate() {
      const caption = ref.current as HTMLLabelElement | null
      const forId = caption?.getAttribute('for') ?? htmlFor!
      const owner = caption ? root.getElementById(forId) : null
      const target = owner?.hasAttribute('data-slider-root')
        ? owner.querySelector<HTMLElement>('[role="slider"]:not([aria-disabled="true"])')
        : owner
      if (target !== owned) detach()
      controlRef.current = target
      if (!target || !caption) return
      // The platform already joins native labels. An injected IDREF would
      // silence a second label or override the control's own aria-label.
      if (
        target.hasAttribute('aria-label') ||
        (caption.control === target &&
          'labels' in target &&
          (target as HTMLInputElement).labels &&
          (target as HTMLInputElement).labels!.length > 1)
      ) {
        detach()
        return
      }
      const ids =
        target.getAttribute('aria-labelledby')?.split(/\s+/).filter(Boolean) ?? []
      if (!ids.includes(id)) {
        let index = 0
        for (const token of ids) {
          const other = root.getElementById(token)
          if (
            other?.getAttribute('for') !== forId ||
            !(other.compareDocumentPosition(caption) & Node.DOCUMENT_POSITION_FOLLOWING)
          )
            break
          index++
        }
        ids.splice(index, 0, id)
        target.setAttribute('aria-labelledby', ids.join(' '))
        owned = target
      }
    }
    associate()
    const observer = new MutationObserver(associate)
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['id', 'for', 'aria-disabled', 'aria-label', 'aria-labelledby'],
    })
    return () => {
      observer.disconnect()
      detach()
      controlRef.current = null
    }
  }, [id, htmlFor, props.asChild, props.render])

  const disabled =
    props.disabled ||
    props.accessibilityState?.disabled ||
    props['aria-disabled'] === true
  useIsomorphicLayoutEffect(() => {
    // Disabled styled hosts can omit their press handler. The HTML label
    // still has a default action, including for programmatic activation.
    const caption = ref.current as HTMLElement | null
    if (!isWeb || !disabled || !caption) return
    const prevent = (event: Event) => event.preventDefault()
    caption.addEventListener('click', prevent)
    return () => caption.removeEventListener('click', prevent)
  }, [disabled, props.asChild, props.render])

  return (
    <LabelProvider id={id} controlRef={controlRef}>
      <LabelFrame
        key={isWeb ? undefined : htmlFor}
        id={id}
        htmlFor={htmlFor}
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
                const target = event.target as unknown as Element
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
                const target = event.target as unknown as Element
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

export const useLabelContext = (element?: HTMLElement | null) => {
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
