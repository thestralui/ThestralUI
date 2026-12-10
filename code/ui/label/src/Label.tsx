import { useComposedRefs } from '@thestralui/compose-refs'
import { isWeb, useIsomorphicLayoutEffect } from '@thestralui/constants'
import { createContext } from '@thestralui/create-context'
import { focusFocusable } from '@thestralui/focusable'
import { SizableText } from '@thestralui/text'
import type { GetProps } from '@thestralui/web'
import { createStyledHOC as styledHOC, styled } from '@thestralui/web'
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
  display: 'flex',
  alignItems: 'center',
  userSelect: 'none',
  cursor: 'default',
})

export type LabelProps = GetProps<typeof LabelFrame> & {
  htmlFor?: string
}

export const Label = /*#__PURE__*/ styledHOC(LabelFrame, function Label(props, outerRef) {
  const { htmlFor, id: idProp, ...labelProps } = props
  const controlRef = React.useRef<HTMLElement | null>(null)
  const ref = React.useRef<any>(null)
  const composedRefs = useComposedRefs(outerRef, ref)
  const backupId = React.useId()
  const id = idProp ?? backupId

  if (isWeb) {
    // layout effect, not effect: write aria-labelledby onto the htmlFor target
    // synchronously before browser paint so assistive tech never sees the
    // labeled control with no aria-labelledby. SSR HTML still ships without it
    // (Label can't know which sibling input it points at on the server) — for
    // SSR-correct a11y, pass aria-labelledby directly to the input.
    useIsomorphicLayoutEffect(() => {
      if (htmlFor) {
        const element = document.getElementById(htmlFor)
        const label = ref.current
        if (label && element) {
          const getAriaLabel = () => element.getAttribute('aria-labelledby')
          const ariaLabelledBy = [id, getAriaLabel()].filter(Boolean).join(' ')
          element.setAttribute('aria-labelledby', ariaLabelledBy)
          controlRef.current = element
          return () => {
            // we re-read the attribute on cleanup because the value in the
            // closure may have changed since the effect ran.
            if (!id) return
            const ariaLabelledBy = getAriaLabel()?.replace(id, '')
            if (ariaLabelledBy === '') {
              element.removeAttribute('aria-labelledby')
            } else if (ariaLabelledBy) {
              element.setAttribute('aria-labelledby', ariaLabelledBy)
            }
          }
        }
      }
    }, [id, htmlFor])
  }

  return (
    <LabelProvider id={id} controlRef={controlRef}>
      <LabelFrame
        id={id}
        // @ts-ignore
        htmlFor={htmlFor}
        {...labelProps}
        ref={composedRefs as any}
        onMouseDown={(event) => {
          props.onMouseDown?.(event)
          // prevent text selection when double clicking label
          if (!event.defaultPrevented && event.detail > 1) {
            event.preventDefault()
          }
        }}
        onPress={(event) => {
          props.onPress?.(event)

          if (isWeb) {
            const control = controlRef.current
            if (
              control &&
              !htmlFor &&
              !event.defaultPrevented &&
              event.isTrusted === true &&
              !control.contains(event.target as unknown as Node)
            ) {
              control.click()
              control.focus()
            }
          } else if (htmlFor) {
            focusFocusable(htmlFor)
          }
        }}
      />
    </LabelProvider>
  )
})

export const useLabelContext = (element?: HTMLElement | null) => {
  const context = useLabelContextImpl('LabelConsumer')
  const { controlRef } = context

  React.useEffect(() => {
    if (element) controlRef.current = element
  }, [element, controlRef])

  return context.id
}
