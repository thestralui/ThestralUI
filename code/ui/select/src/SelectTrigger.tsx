import { registerFocusable } from '@thestralui/focusable'
import { useNativeControlLabel } from '@thestralui/web/internal-runtime'
import { useComposedRefs } from '@thestralui/compose-refs'
import {
  createChangeEventDetails,
  createStyledHOC,
  useConfiguration,
  styled,
  Text,
  View,
  type GetProps,
} from '@thestralui/core'
import { composeEventHandlers } from '@thestralui/helpers'
import { LabelFrame } from '@thestralui/label'
import * as React from 'react'

import { useSelectContext, useSelectItemParentContext } from './context'
import { isWeb } from './constants'
import { VoiceOverTrigger } from './NativeSelectPicker'
import { useSelectFocusReturn } from './useSelectFocusReturn'
import type { SelectOpenChangeDetails, SelectScopedProps } from './types'

const TRIGGER_NAME = 'SelectTrigger'
export const SelectTriggerFrame = styled(View, {
  displayName: TRIGGER_NAME,
  alignItems: 'center',
  flexDirection: 'row',
  // Only the built-in host supplies the fallback type. A custom target can
  // be a link or submit button, and owns both its type and accessible name.
  render:
    process.env.THESTRALUI_TARGET === 'web'
      ? React.createElement(function TriggerHost(
          props: React.ComponentPropsWithRef<'button'>
        ) {
          return <button type="button" {...props} />
        })
      : undefined,
})

export type SelectTriggerProps = SelectScopedProps<GetProps<typeof SelectTriggerFrame>>

export const SelectTrigger = createStyledHOC(
  SelectTriggerFrame,
  function SelectTrigger(propsIn: SelectScopedProps<{}>, forwardedRef) {
    const props: SelectTriggerProps = propsIn
    const { scope, disabled: ownDisabled = false, ...triggerProps } = props
    const disabled = useConfiguration().fieldsetDisabled || ownDisabled
    const context = useSelectContext(scope)
    const itemParentContext = useSelectItemParentContext(scope)
    const labelId = React.useId()
    const caption = useNativeControlLabel(itemParentContext.id)
    if (caption && !triggerProps['aria-label'] && !triggerProps.accessibilityLabel)
      triggerProps.accessibilityLabel = caption
    const [button, setButton] = React.useState<React.ComponentRef<
      typeof SelectTriggerFrame
    > | null>(null)
    const recovery = useSelectFocusReturn(context.open)
    const trigger = React.useRef<React.ComponentRef<typeof SelectTriggerFrame>>(null)
    const { id, requestOpenChange } = itemParentContext
    React.useEffect(() => {
      if (isWeb || !id) return
      // A native picker never mounts the drawn trigger, so a label must
      // not toggle a second, invisible popup state on its behalf.
      const control = {
        disabled,
        focus: () => trigger.current?.focus(),
        activate: () =>
          requestOpenChange(
            !context.open,
            createChangeEventDetails('trigger-press') as SelectOpenChangeDetails
          ),
      }
      return registerFocusable(id, control)
    }, [id, disabled, context.open, requestOpenChange])
    const composedRefs = useComposedRefs(
      forwardedRef,
      recovery,
      trigger,
      context.floatingContext?.refs.setReference as any,
      isWeb ? setButton : undefined
    )
    // whether the press in flight began as a touch, so its click opens
    const pressIsTouch = React.useRef(false)

    if (itemParentContext.shouldRenderWebNative) {
      const labelledBy =
        triggerProps['aria-labelledby'] ?? triggerProps.accessibilityLabelledBy
      return (
        <LabelFrame
          id={triggerProps.id === itemParentContext.id ? undefined : triggerProps.id}
          position="absolute"
          width={1}
          height={1}
          overflow="hidden"
          clipPath="inset(50%)"
          htmlFor={itemParentContext.id}
          aria-labelledby={Array.isArray(labelledBy) ? labelledBy.join(' ') : labelledBy}
        >
          {triggerProps['aria-label'] ??
            triggerProps.accessibilityLabel ??
            triggerProps.children}
        </LabelFrame>
      )
    }

    const toggleOpen = (
      event?: any,
      reason: 'trigger-press' | 'keyboard' = 'trigger-press'
    ) => {
      if (!disabled) {
        itemParentContext.requestOpenChange(
          !context.open,
          createChangeEventDetails(
            reason,
            event?.nativeEvent || event,
            event?.currentTarget
          ) as SelectOpenChangeDetails
        )
      }
    }
    const interactionProps =
      process.env.THESTRALUI_TARGET === 'web' && context.interactions
        ? context.interactions.getReferenceProps({
            ...triggerProps,
            onMouseDown: composeEventHandlers(triggerProps.onMouseDown as any, () =>
              context.floatingContext?.update?.()
            ),
          } as any)
        : {
            ...triggerProps,
            ...(process.env.THESTRALUI_TARGET === 'web' || isWeb
              ? {
                  // a mouse opens on press so a press, drag and release picks
                  // in one gesture. a touch opens on release, as a native
                  // select does: opening on touchstart mounts the sheet
                  // overlay under the finger, and the same tap's click then
                  // lands on it and closes the sheet again.
                  onMouseDown: composeEventHandlers(
                    triggerProps.onMouseDown as any,
                    (event: any) => {
                      pressIsTouch.current = event.type === 'touchstart'
                      if (pressIsTouch.current) return
                      event.preventDefault()
                      toggleOpen(event)
                    }
                  ),
                  onPress: composeEventHandlers(
                    triggerProps.onPress as any,
                    (event: any) => {
                      if (!pressIsTouch.current) return
                      pressIsTouch.current = false
                      toggleOpen(event)
                    }
                  ),
                }
              : {
                  onPress: composeEventHandlers(triggerProps.onPress as any, toggleOpen),
                }),
            onKeyDown: composeEventHandlers(
              triggerProps.onKeyDown as any,
              (event: any) => {
                const key = event.key ?? event.nativeEvent?.key
                if (
                  key === 'Enter' ||
                  key === ' ' ||
                  (key === 'ArrowDown' && !context.open)
                ) {
                  event.preventDefault()
                  toggleOpen(event, 'keyboard')
                }
              }
            ),
          }

    let children = triggerProps.children
    const slot =
      triggerProps.asChild &&
      React.isValidElement<{ children?: React.ReactNode; 'aria-label'?: string }>(
        children
      )
        ? children
        : null
    const labelContents = slot ? slot.props.children : children
    const label =
      isWeb && labelContents != null ? (
        <Text id={labelId} display="contents">
          {labelContents}
        </Text>
      ) : null
    if (label) children = slot ? React.cloneElement(slot, undefined, label) : label

    return (
      <SelectTriggerFrame
        {...(process.env.THESTRALUI_TARGET !== 'web' &&
          !isWeb && {
            accessible: true,
            accessibilityRole: 'button' as const,
            accessibilityState: { expanded: context.open, disabled },
          })}
        render={
          VoiceOverTrigger && !triggerProps.asChild ? (
            <VoiceOverTrigger
              registry={itemParentContext.registry}
              selection={context.selectedValues}
            />
          ) : (
            'button'
          )
        }
        type="button"
        tabIndex={isWeb && disabled ? -1 : undefined}
        id={itemParentContext.id}
        aria-labelledby={
          label &&
          !triggerProps['aria-label'] &&
          !slot?.props['aria-label'] &&
          !(button as HTMLButtonElement | null)?.labels?.length
            ? labelId
            : undefined
        }
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={context.open}
        aria-controls={context.open ? context.sheetViewportId : undefined}
        {...(process.env.THESTRALUI_TARGET === 'web' && {
          'data-state': context.open ? 'open' : 'closed',
        })}
        aria-autocomplete="none"
        {...(isWeb ? { dir: context.dir } : { direction: context.dir })}
        disabled={disabled}
        data-disabled={disabled ? '' : undefined}
        {...interactionProps}
        ref={composedRefs}
      >
        {children}
      </SelectTriggerFrame>
    )
  }
)
