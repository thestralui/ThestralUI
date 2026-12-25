import { useComposedRefs } from '@thestralui/compose-refs'
import { isWeb, useIsomorphicLayoutEffect } from '@thestralui/constants'
import { createContext } from '@thestralui/create-context'
import { focusFocusable } from '@thestralui/focusable'
import { SizableText } from '@thestralui/text'
import type { GetProps } from '@thestralui/web'
import { createStyledHOC as styledHOC, styled } from '@thestralui/web'
import { registerNativeControlLabel } from '@thestralui/web/internal-runtime'
import * as React from 'react'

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
    if (!isWeb && htmlFor && caption) return registerNativeControlLabel(htmlFor, caption)
  }, [htmlFor, caption])
  useIsomorphicLayoutEffect(() => {
    if (!isWeb && externalId && caption)
      return registerNativeControlLabel('aria-labelledby:' + externalId, caption)
  }, [externalId, caption])

  useIsomorphicLayoutEffect(() => {
    if (!isWeb || !htmlFor) return
    const doc: Document = ref.current?.ownerDocument ?? document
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
      const owner = ref.current ? doc.getElementById(htmlFor!) : null
      const target = owner?.hasAttribute('data-slider-root')
        ? owner.querySelector<HTMLElement>('[role="slider"]:not([aria-disabled="true"])')
        : owner
      if (target === controlRef.current && target?.isConnected) return
      detach()
      controlRef.current = target
      if (!target) return
      const ids =
        target.getAttribute('aria-labelledby')?.split(/\s+/).filter(Boolean) ?? []
      if (!ids.includes(id)) {
        target.setAttribute('aria-labelledby', [id, ...ids].join(' '))
        owned = target
      }
    }
    associate()
    const observer = new MutationObserver(associate)
    observer.observe(doc, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['id', 'aria-disabled'],
    })
    return () => {
      observer.disconnect()
      detach()
      controlRef.current = null
    }
  }, [id, htmlFor])

  return (
    <LabelProvider id={id} controlRef={controlRef}>
      <LabelFrame
        key={isWeb ? undefined : htmlFor}
        id={id}
        // @ts-ignore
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
              setRendered((previous) =>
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
                if (!event.defaultPrevented && event.detail > 1) {
                  event.preventDefault()
                }
              }
            : props.onMouseDown
        }
        onPress={
          isWeb || htmlFor || props.onPress
            ? (event) => {
                props.onPress?.(event)

                if (isWeb) {
                  const control = controlRef.current
                  if (
                    htmlFor &&
                    control?.isConnected &&
                    control.getAttribute('role') === 'slider' &&
                    !event.defaultPrevented
                  ) {
                    control.focus()
                  } else if (
                    control?.isConnected &&
                    !htmlFor &&
                    !event.defaultPrevented &&
                    event.isTrusted === true &&
                    !control.contains(event.target as unknown as Node)
                  ) {
                    control.click()
                    control.focus()
                  }
                } else if (htmlFor && !event.defaultPrevented) {
                  focusFocusable(htmlFor)
                }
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
