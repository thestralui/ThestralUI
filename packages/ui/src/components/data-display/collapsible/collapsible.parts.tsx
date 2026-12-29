import { controlLabel } from '../../../behaviors/accessibility/controlLabel'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { createRefComponent } from '../../../runtime/refs/compose-refs'
import { useComposedRefs } from '../../../runtime/refs'
import {
  guardDrawnControl,
  shouldRenderNativePlatform,
} from '../../../runtime/ports/control-mode'
import { type NativeValue } from '../../../../../core/src/controls/platform'
import { SystemControlFrame, SystemDisclosure } from '../../../styling/systemComponents'
import { Text } from '../../../styling/types/native-view'
import type { AnimatePresenceProps } from '../../../behaviors/presence/types'
import { AnimatePresence } from '../../../behaviors/presence/AnimatePresence'
import { ResetPresence } from '../../../behaviors/presence/PresenceContext'
import { composeEventHandlers } from '../../../styling/composeEventHandlers'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { ButtonNestingContext } from '../../../behaviors/accessibility/NestingContext'
import type { YStackProps } from '../../layout/stack'
import { useControllableState } from '../../../hooks/use-controllable-state'
import type { GetProps, ThestralUIElement } from '../../../styling/types/types'
import type { ViewProps } from '../../../styling/View'
import { View } from '../../../styling/View'
import { createStyledContext } from '../../../styling/createStyledContext'
import { isAndroid, isWeb } from '../../../runtime/environment'
import { styled } from '../../../styling/styled'
import * as React from 'react'

/* -------------------------------------------------------------------------------------------------
 * Collapsible
 * -----------------------------------------------------------------------------------------------*/

const COLLAPSIBLE_NAME = 'Collapsible'

type ScopedProps<P> = P & { __scopeCollapsible?: string }

type CollapsibleContextValue = {
  contentId?: string
  registerContent: (id: string) => () => void
  triggerRef: React.RefObject<ThestralUIElement | null>
  disclosure?: 'Accordion' | 'Collapsible'
  direction?: 'ltr' | 'rtl'
  disabled?: boolean
  open: boolean
  onOpenToggle(): void
}

const { Provider: CollapsibleProvider, useStyledContext: useCollapsibleContext } =
  createStyledContext<CollapsibleContextValue>()

interface CollapsibleProps extends ViewProps, Pick<YStackProps, 'onLayout'> {
  dir?: 'ltr' | 'rtl'
  native?: NativeValue<'mobile' | 'ios' | 'android'>
  defaultOpen?: boolean
  open?: boolean
  disabled?: boolean
  onOpenChange?(open: boolean): void
}

const _Collapsible = create_Collapsible()
function create_Collapsible() {
  const _Collapsible = createRefComponent<
    ThestralUIElement,
    ScopedProps<CollapsibleProps> & { __disclosureComponent?: 'Accordion' }
  >((props, forwardedRef) => {
    const {
      __scopeCollapsible,
      __disclosureComponent: component = 'Collapsible',
      native,
      open: openProp,
      defaultOpen,
      disabled,
      onOpenChange,
      ...collapsibleProps
    } = props

    const [open = false, setOpen] = useControllableState({
      prop: openProp,
      defaultProp: defaultOpen!,
      onChange: onOpenChange,
    })

    const platform =
      process.env.THESTRALUI_TARGET === 'web' ? null : shouldRenderNativePlatform(native)
    const [panels, setPanels] = React.useState<string[]>([])
    const registerContent = React.useCallback((id: string) => {
      setPanels((current) => [...current, id])
      return () => setPanels((current) => current.filter((panel) => panel !== id))
    }, [])
    const triggerRef = React.useRef<ThestralUIElement>(null)
    const onOpenToggle = React.useCallback(
      () => setOpen((prevOpen) => !prevOpen),
      [setOpen]
    )
    if (
      platform === 'android' &&
      !guardDrawnControl(component, 'Android has no system disclosure row.')
    )
      return null

    return (
      <CollapsibleProvider
        scope={__scopeCollapsible}
        disclosure={platform === 'ios' || platform === 'android' ? component : undefined}
        direction={collapsibleProps.dir}
        disabled={disabled}
        contentId={panels.join(' ') || undefined}
        registerContent={registerContent}
        triggerRef={triggerRef}
        open={open}
        onOpenToggle={onOpenToggle}
      >
        <View
          data-state={getState(open)}
          data-disabled={disabled ? '' : undefined}
          {...collapsibleProps}
          ref={forwardedRef}
        />
      </CollapsibleProvider>
    )
  })
  _Collapsible.displayName = COLLAPSIBLE_NAME
  return _Collapsible
}

/* -------------------------------------------------------------------------------------------------
 * CollapsibleTrigger
 * -----------------------------------------------------------------------------------------------*/

function nativeContent(children: React.ReactNode, trigger = false): React.ReactNode {
  if (process.env.THESTRALUI_TARGET !== 'native') return children
  if (typeof children === 'string' || typeof children === 'number')
    return <Text {...(trigger && { flexShrink: 1, minWidth: 0 })}>{children}</Text>
  if (
    React.isValidElement<{ children?: React.ReactNode }>(children) &&
    children.type === React.Fragment
  )
    return React.cloneElement(
      children,
      undefined,
      nativeContent(children.props.children, trigger)
    )
  return Array.isArray(children)
    ? React.Children.map(children, (child) => nativeContent(child, trigger))
    : children
}

const TRIGGER_NAME = 'CollapsibleTrigger'

type CollapsibleTriggerProps = Omit<GetProps<typeof View>, 'children'> &
  Pick<YStackProps, 'onLayout'> & {
    children?: React.ReactNode | ((state: { open: boolean }) => React.ReactNode)
  }

const CollapsibleTriggerFrame = styled(View, {
  displayName: TRIGGER_NAME,
  render: 'button',
  ...(isWeb && { type: 'button' }),
  // Break only words that cannot fit. Also reaches nested heading labels.
  wordBreak: 'web:break-word',
})

const CollapsibleTrigger = createCollapsibleTrigger()
function createCollapsibleTrigger() {
  const CollapsibleTrigger = createStyledHOC(
    CollapsibleTriggerFrame,
    (props: ScopedProps<CollapsibleTriggerProps>, forwardedRef) => {
      const { __scopeCollapsible, children, ...triggerProps } = props
      const context = useCollapsibleContext(__scopeCollapsible)
      const triggerRef = useComposedRefs(forwardedRef, context.triggerRef)
      const content =
        typeof children === 'function' ? children({ open: context.open }) : children
      if (process.env.THESTRALUI_TARGET !== 'web' && context.disclosure) {
        const label = controlLabel(content, true)
        if (label && !props.asChild && !props.onLongPress) {
          const {
            testID,
            disabled,
            'aria-disabled': locked,
            onPress,
            onClick,
            ...frame
          } = triggerProps
          return (
            <View alignSelf="stretch" {...frame} asChild ref={triggerRef}>
              <SystemControlFrame>
                <SystemDisclosure
                  component={context.disclosure}
                  testID={testID}
                  label={label}
                  expanded={context.open}
                  direction={context.direction}
                  disabled={!!context.disabled || disabled === true}
                  locked={locked === true}
                  onPress={
                    onPress
                      ? composeEventHandlers(onPress, context.onOpenToggle)
                      : composeEventHandlers(onClick, context.onOpenToggle)
                  }
                />
              </SystemControlFrame>
            </View>
          )
        }
        if (process.env.NODE_ENV !== 'production') {
          console.warn(
            `[ThestralUI] ${context.disclosure} native requires a text trigger without asChild or long-press handlers. Using the drawn trigger.`
          )
        }
      }

      return (
        <CollapsibleTriggerFrame
          // closed content is unmounted, so only name it while it exists
          aria-controls={context.open ? context.contentId : undefined}
          aria-expanded={context.open || false}
          data-state={getState(context.open)}
          data-disabled={context.disabled ? '' : undefined}
          {...(triggerProps as any)}
          {...(isAndroid &&
            !context.disabled &&
            !triggerProps.disabled &&
            triggerProps['aria-disabled'] !== true && {
              accessibilityActions: [
                ...(triggerProps.accessibilityActions ?? []).filter(
                  ({ name }) => name !== 'expand' && name !== 'collapse'
                ),
                { name: context.open ? 'collapse' : 'expand' },
              ],
              onAccessibilityAction: composeEventHandlers(
                triggerProps.onAccessibilityAction,
                (event) => {
                  if (
                    event.nativeEvent.actionName ===
                    (context.open ? 'collapse' : 'expand')
                  ) {
                    context.onOpenToggle()
                  }
                }
              ),
            })}
          disabled={context.disabled || triggerProps.disabled}
          ref={triggerRef}
          onPress={
            context.disabled || triggerProps.disabled
              ? undefined
              : composeEventHandlers(props.onPress, context.onOpenToggle)
          }
        >
          {isWeb &&
          !props.asChild &&
          (props.render == null || props.render === 'button') ? (
            <ButtonNestingContext.Provider value>{content}</ButtonNestingContext.Provider>
          ) : (
            nativeContent(content, true)
          )}
        </CollapsibleTriggerFrame>
      )
    }
  )
  CollapsibleTrigger.displayName = TRIGGER_NAME
  return CollapsibleTrigger
}

/* -------------------------------------------------------------------------------------------------
 * CollapsibleContent
 * -----------------------------------------------------------------------------------------------*/

export interface CollapsibleContentExtraProps extends AnimatePresenceProps {
  /**
   * Used to force mounting when more control is needed. Useful when
   * controlling animation with React animation libraries.
   */
  forceMount?: boolean
}

interface CollapsibleContentProps extends CollapsibleContentExtraProps, YStackProps {}

const CONTENT_NAME = 'CollapsibleContent'

const CollapsibleContentFrame = styled(View, {
  displayName: CONTENT_NAME,
})

const CollapsibleContent = createCollapsibleContent()
function createCollapsibleContent() {
  const CollapsibleContent = createStyledHOC(
    CollapsibleContentFrame,
    (props: CollapsibleContentProps, forwardedRef) => {
      const {
        forceMount,
        mode,
        initial,
        custom,
        onExitComplete,
        presenceAffectsLayout,
        children,
        __scopeCollapsible,
        ...contentProps
      }: ScopedProps<typeof props> = props
      const context = useCollapsibleContext(__scopeCollapsible)

      const defaultId = React.useId()
      const slot =
        contentProps.asChild &&
        React.isValidElement<{ id?: string; nativeID?: string }>(children)
          ? children.props
          : undefined
      const contentId =
        slot?.id ??
        slot?.nativeID ??
        contentProps.id ??
        contentProps.nativeID ??
        defaultId
      const { registerContent } = context
      React.useLayoutEffect(
        () => registerContent(contentId),
        [contentId, registerContent]
      )

      const focused = React.useRef(false)
      React.useLayoutEffect(() => {
        if (context.open || !focused.current) return
        focused.current = false
        context.triggerRef.current?.focus?.()
      }, [context.open, context.triggerRef])

      return (
        <AnimatePresence
          mode={mode}
          initial={initial}
          custom={custom}
          onExitComplete={onExitComplete}
          presenceAffectsLayout={presenceAffectsLayout}
          passThrough={contentProps.passThrough}
        >
          {forceMount || context.open ? (
            <CollapsibleContentFrame
              ref={forwardedRef}
              {...contentProps}
              id={contentId}
              onFocus={(event) => {
                focused.current = true
                contentProps.onFocus?.(event)
              }}
              onBlur={(event) => {
                focused.current = false
                contentProps.onBlur?.(event)
              }}
            >
              {contentProps.asChild ? (
                nativeContent(children)
              ) : (
                <ResetPresence>{nativeContent(children)}</ResetPresence>
              )}
            </CollapsibleContentFrame>
          ) : null}
        </AnimatePresence>
      )
    }
  )
  CollapsibleContent.displayName = CONTENT_NAME
  return CollapsibleContent
}

/* -----------------------------------------------------------------------------------------------*/

function getState(open?: boolean) {
  return open ? 'open' : 'closed'
}

const Collapsible = withStaticProperties(_Collapsible, {
  Trigger: CollapsibleTrigger,
  Content: CollapsibleContent,
})

export {
  Collapsible,
  CollapsibleContent,
  CollapsibleContentFrame,
  CollapsibleTrigger,
  CollapsibleTriggerFrame,
}

export type { CollapsibleContentProps, CollapsibleProps, CollapsibleTriggerProps }
