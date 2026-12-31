import { ButtonNestingContext } from '../../../behaviors/accessibility/NestingContext'
import { NativeTriggerContext, type NativeTriggerState } from './native-select-parts'
import { useRegisterFocusable } from '../../../runtime/overlay/registry'
import { useNativeControlLabel } from '../../../behaviors/accessibility/nativeControlLabels'
import { useComposedRefs } from '../../../runtime/refs'
import { createChangeEventDetails } from '../../../styling/eventDetails'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { useConfiguration } from '../../../styling/ComponentContext'
import { styled } from '../../../styling/styled'
import { Text } from '../../../styling/types/native-view'
import { View } from '../../../styling/types/native-view'
import { type GetProps } from '../../../styling/types/types'
import { composeEventHandlers } from '../../../styling/composeEventHandlers'
import * as React from 'react'

import { useSelectContext, useSelectItemParentContext } from './select.context'
import { isWeb } from './select.constants'
import { VoiceOverTrigger } from './native-select-picker'
import { useSelectFocusReturn } from './use-select-focus-return'
import type { SelectOpenChangeDetails, SelectScopedProps } from './select.types'

const TRIGGER_NAME = 'SelectTrigger'
export const SelectTriggerFrame = styled(View, {
  displayName: TRIGGER_NAME,
  alignItems: 'center',
  flexDirection: 'row',
  // Render the named control directly so layout and animation drivers see its tag.
  render: process.env.THESTRALUI_TARGET === 'web' ? 'button' : undefined,
  ...(process.env.THESTRALUI_TARGET === 'web' && { type: 'button' }),
})

export type SelectTriggerProps = SelectScopedProps<GetProps<typeof SelectTriggerFrame>>

function findPlaceholder(children: React.ReactNode): string | undefined {
  for (const child of React.Children.toArray(children)) {
    if (
      !React.isValidElement<{
        placeholder?: React.ReactNode
        children?: React.ReactNode
      }>(child)
    )
      continue
    if (typeof child.props.placeholder === 'string') return child.props.placeholder
    const nested = findPlaceholder(child.props.children)
    if (nested) return nested
  }
}

function NativeTrigger({ disabled, placeholder, label, labelledBy }: NativeTriggerState) {
  const publish = React.useContext(NativeTriggerContext)
  React.useLayoutEffect(() => {
    if (!publish) return
    publish({ disabled, placeholder, label, labelledBy })
    return () => publish(null)
  }, [publish, disabled, placeholder, label, labelledBy])
  return null
}

// On web, the floating scope and the label element already own focus.
const useTriggerBinding =
  process.env.THESTRALUI_TARGET === 'web' || isWeb
    ? () => undefined
    : useNativeTriggerBinding

function useNativeTriggerBinding(
  itemParentContext: ReturnType<typeof useSelectItemParentContext>,
  open: boolean,
  disabled: SelectTriggerProps['disabled']
) {
  const caption = useNativeControlLabel(itemParentContext.id)
  const recovery = useSelectFocusReturn(open)
  const trigger = React.useRef<React.ComponentRef<typeof SelectTriggerFrame>>(null)
  const { id, requestOpenChange } = itemParentContext
  const registerFocusable = useRegisterFocusable()
  React.useEffect(() => {
    if (!id) return
    // A native picker never mounts the drawn trigger, so a label must
    // not toggle a second, invisible popup state on its behalf.
    const control = {
      disabled,
      focus: () => trigger.current?.focus(),
      activate: () =>
        requestOpenChange(
          !open,
          createChangeEventDetails('trigger-press') as SelectOpenChangeDetails
        ),
    }
    return registerFocusable(id, control)
  }, [registerFocusable, id, disabled, open, requestOpenChange])
  return { recovery, trigger, caption }
}

export const SelectTrigger = createStyledHOC(
  SelectTriggerFrame,
  function SelectTrigger(propsIn: SelectScopedProps<{}>, forwardedRef) {
    const props: SelectTriggerProps = propsIn
    const { scope, disabled: ownDisabled = false, ...triggerProps } = props
    const disabled = useConfiguration().fieldsetDisabled || ownDisabled
    const context = useSelectContext(scope)
    const itemParentContext = useSelectItemParentContext(scope)
    const labelId = React.useId()
    const [button, setButton] = React.useState<React.ComponentRef<
      typeof SelectTriggerFrame
    > | null>(null)
    const binding = useTriggerBinding(itemParentContext, context.open, disabled)
    if (
      process.env.THESTRALUI_TARGET !== 'web' &&
      binding?.caption &&
      !triggerProps['aria-label'] &&
      !triggerProps.accessibilityLabel
    )
      triggerProps.accessibilityLabel = binding.caption
    const composedRefs = useComposedRefs(
      forwardedRef,
      binding?.recovery,
      binding?.trigger,
      context.floatingContext?.refs.setReference as any,
      isWeb ? setButton : undefined
    )
    // whether the press in flight began as a touch, so its click opens
    const pressIsTouch = React.useRef(false)

    if (itemParentContext.shouldRenderWebNative) {
      const labelledBy =
        triggerProps['aria-labelledby'] ?? triggerProps.accessibilityLabelledBy
      return (
        <NativeTrigger
          disabled={disabled === true}
          placeholder={findPlaceholder(triggerProps.children)}
          labelledBy={Array.isArray(labelledBy) ? labelledBy.join(' ') : labelledBy}
          label={triggerProps['aria-label'] ?? triggerProps.accessibilityLabel}
        />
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
          process.env.THESTRALUI_TARGET !== 'web' &&
          VoiceOverTrigger &&
          !triggerProps.asChild ? (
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
        {isWeb &&
        !triggerProps.asChild &&
        (triggerProps.render == null || triggerProps.render === 'button') ? (
          <ButtonNestingContext.Provider value>{children}</ButtonNestingContext.Provider>
        ) : (
          children
        )}
      </SelectTriggerFrame>
    )
  },
  // Web select/optgroup/option elements cannot contain Theme host spans.
  // The drawn frame receives the original theme prop directly.
  { disableTheme: isWeb }
)
