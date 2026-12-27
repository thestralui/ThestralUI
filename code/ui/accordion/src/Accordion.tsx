import {
  controlLabel,
  createStyledHOC,
  createRefComponent,
  getConfig,
  useConfiguration,
  shouldRenderNativePlatform,
  type NativeValue,
} from '@thestralui/core'
import { Collapsible } from '@thestralui/collapsible'
import { createCollection } from '@thestralui/collection'
import { useComposedRefs } from '@thestralui/compose-refs'
import {
  isAndroid,
  isWeb as runtimeIsWeb,
  useIsomorphicLayoutEffect,
} from '@thestralui/constants'
import type { GetProps, GetRef, ThestralUIElement } from '@thestralui/core'
import { View, createStyledContext, styled } from '@thestralui/core'
import { composeEventHandlers, withStaticProperties } from '@thestralui/helpers'
import { YStack } from '@thestralui/stacks'
import { H1, wrapChildrenInText } from '@thestralui/text'
import { useControllableState } from '@thestralui/use-controllable-state'
import { useDirection } from '@thestralui/use-direction'
import { useKeyboardTarget } from '@thestralui/web/internal-runtime'
import * as React from 'react'

const isWeb = process.env.THESTRALUI_TARGET === 'web' || runtimeIsWeb

type Direction = 'ltr' | 'rtl'

/* -------------------------------------------------------------------------------------------------
 * Accordion
 * -----------------------------------------------------------------------------------------------*/

const ACCORDION_NAME = 'Accordion'
const ACCORDION_KEYS = {
  horizontal: ['Home', 'End', 'ArrowLeft', 'ArrowRight'],
  vertical: ['Home', 'End', 'ArrowUp', 'ArrowDown'],
}

const [Collection, useCollection] = createCollection<
  AccordionTrigger,
  { disabled?: boolean; focusNative?: () => void }
>(ACCORDION_NAME)

type ScopedProps<P> = P & { __scopeAccordion?: string }

type AccordionElement = AccordionImplMultipleElement | AccordionImplSingleElement
interface AccordionSingleProps extends AccordionImplSingleProps {
  type: 'single'
}
interface AccordionMultipleProps extends AccordionImplMultipleProps {
  type: 'multiple'
}

const ACCORDION_CONTEXT = 'Accordion'

const AccordionComponent = createRefComponent<
  AccordionElement,
  ScopedProps<AccordionSingleProps | AccordionMultipleProps>
>((props: ScopedProps<AccordionSingleProps | AccordionMultipleProps>, forwardedRef) => {
  const { type, ...accordionProps } = props
  const singleProps = accordionProps as AccordionImplSingleProps
  const multipleProps = accordionProps as AccordionImplMultipleProps

  return (
    <Collection.Provider scope={props.__scopeAccordion || ACCORDION_CONTEXT}>
      {type === 'multiple' ? (
        <AccordionImplMultiple {...multipleProps} ref={forwardedRef} />
      ) : (
        <AccordionImplSingle {...singleProps} ref={forwardedRef} />
      )}
    </Collection.Provider>
  )
})

AccordionComponent.displayName = ACCORDION_NAME

AccordionComponent.propTypes = {
  type(props: { type?: string; value?: unknown; defaultValue?: unknown }) {
    const value = props.value || props.defaultValue
    if (props.type && !['single', 'multiple'].includes(props.type)) {
      return new Error(
        'Invalid prop `type` supplied to `Accordion`. Expected one of `single | multiple`.'
      )
    }
    if (props.type === 'multiple' && typeof value === 'string') {
      return new Error(
        'Invalid prop `type` supplied to `Accordion`. Expected `single` when `defaultValue` or `value` is type `string`.'
      )
    }
    if (props.type === 'single' && Array.isArray(value)) {
      return new Error(
        'Invalid prop `type` supplied to `Accordion`. Expected `multiple` when `defaultValue` or `value` is type `string[]`.'
      )
    }
    return null
  },
}

/* -----------------------------------------------------------------------------------------------*/

type AccordionValueContextValue = {
  value: string[]
  onItemOpen(value: string): void
  onItemClose(value: string): void
}

const { Provider: AccordionValueProvider, useStyledContext: useAccordionValueContext } =
  createStyledContext<AccordionValueContextValue>()

const {
  Provider: AccordionCollapsibleProvider,
  useStyledContext: useAccordionCollapsibleContext,
} = createStyledContext()

type AccordionImplSingleElement = AccordionImplElement

interface AccordionImplSingleProps extends AccordionImplProps {
  /**
   * The controlled stateful value of the accordion item whose content is expanded.
   */
  value?: string
  /**
   * The value of the item whose content is expanded when the accordion is initially rendered. Use
   * `defaultValue` if you do not need to control the state of an accordion.
   */
  defaultValue?: string
  /**
   * The callback that fires when the state of the accordion changes.
   */
  onValueChange?(value: string): void
  /**
   * Whether an accordion item can be collapsed after it has been opened.
   * @default false
   */
  collapsible?: boolean
}

const AccordionImplSingle = createRefComponent<
  AccordionImplSingleElement,
  ScopedProps<AccordionImplSingleProps>
>((props: ScopedProps<AccordionImplSingleProps>, forwardedRef) => {
  const {
    value: valueProp,
    defaultValue,
    control,
    onValueChange,
    collapsible = false,
    ...accordionSingleProps
  } = props

  const [value, setValue] = useControllableState<string | null>({
    prop: valueProp,
    defaultProp: defaultValue ?? null,
    onChange(next) {
      onValueChange?.(next ?? '')
      control?.(next !== null ? [next] : [])
    },
  })

  return (
    <AccordionValueProvider
      scope={props.__scopeAccordion}
      value={value !== null ? [value] : []}
      onItemOpen={setValue}
      onItemClose={React.useCallback(
        (item: string) =>
          collapsible && setValue((current) => (current === item ? null : current)),
        [setValue, collapsible]
      )}
    >
      <AccordionCollapsibleProvider
        scope={props.__scopeAccordion}
        collapsible={collapsible}
      >
        <AccordionImpl {...accordionSingleProps} ref={forwardedRef} />
      </AccordionCollapsibleProvider>
    </AccordionValueProvider>
  )
})

/* -----------------------------------------------------------------------------------------------*/
type AccordionImplMultipleElement = AccordionImplElement
interface AccordionImplMultipleProps extends AccordionImplProps {
  /**
   * The controlled stateful value of the accordion items whose contents are expanded.
   */
  value?: string[]
  /**
   * The value of the items whose contents are expanded when the accordion is initially rendered. Use
   * `defaultValue` if you do not need to control the state of an accordion.
   */
  defaultValue?: string[]
  /**
   * The callback that fires when the state of the accordion changes.
   */
  onValueChange?(value: string[]): void
}

const AccordionImplMultiple = createRefComponent<
  AccordionImplMultipleElement,
  ScopedProps<AccordionImplMultipleProps>
>((props: ScopedProps<AccordionImplMultipleProps>, forwardedRef) => {
  const {
    value: valueProp,
    defaultValue,
    onValueChange,
    control,
    ...accordionMultipleProps
  } = props

  const [value, setValue] = useControllableState({
    prop: valueProp,
    defaultProp: defaultValue || [],
    onChange(next) {
      onValueChange?.(next)
      control?.(next)
    },
  })

  const handleItemOpen = React.useCallback(
    (itemValue: string) =>
      setValue((prevValue = []) =>
        prevValue.includes(itemValue) ? prevValue : [...prevValue, itemValue]
      ),
    [setValue]
  )

  const handleItemClose = React.useCallback(
    (itemValue: string) =>
      setValue((prevValue = []) => prevValue.filter((value) => value !== itemValue)),
    [setValue]
  )

  return (
    <AccordionValueProvider
      scope={props.__scopeAccordion}
      value={value || []}
      onItemOpen={handleItemOpen}
      onItemClose={handleItemClose}
    >
      <AccordionCollapsibleProvider scope={props.__scopeAccordion} collapsible={true}>
        <AccordionImpl {...accordionMultipleProps} ref={forwardedRef} />
      </AccordionCollapsibleProvider>
    </AccordionValueProvider>
  )
})

/* -----------------------------------------------------------------------------------------------*/

type AccordionImplContextValue = {
  native?: 'ios' | 'android'
  disabled?: boolean
  onTriggerKey: NonNullable<AccordionImplProps['onKeyDown']>
  direction: AccordionImplProps['dir']
  orientation: AccordionImplProps['orientation']
}

const { Provider: AccordionImplProvider, useStyledContext: useAccordionContext } =
  createStyledContext<AccordionImplContextValue>()

type AccordionImplElement = ThestralUIElement
type PrimitiveDivProps = GetProps<typeof View>
interface AccordionImplProps extends PrimitiveDivProps {
  native?: NativeValue<'mobile' | 'ios' | 'android'>
  /**
   * Whether or not an accordion is disabled from user interaction.
   *
   * @defaultValue false
   */
  disabled?: boolean
  /**
   * The layout in which the Accordion operates.
   * @default vertical
   */
  orientation?: React.AriaAttributes['aria-orientation']
  /**
   * The language read direction.
   */
  dir?: Direction
  /**
   *  The callback that fires when the state of the accordion changes. for use with `useAccordion`
   * @param selected - The values of the accordion items whose contents are expanded.
   */
  control?(selected: string[]): void
}

const AccordionImpl = createRefComponent<AccordionImplElement, AccordionImplProps>(
  (props: ScopedProps<AccordionImplProps>, forwardedRef) => {
    const {
      __scopeAccordion,
      native,
      disabled,
      dir,
      orientation = 'vertical',
      ...accordionProps
    } = props

    const accordionRef = React.useRef<AccordionImplElement>(null)
    const composedRef = useComposedRefs(accordionRef, forwardedRef)
    const getItems = useCollection(__scopeAccordion || ACCORDION_CONTEXT)
    const direction = useDirection(dir)
    const isDirectionLTR = direction === 'ltr'
    const platform = shouldRenderNativePlatform(native)
    const horizontalDisclosure =
      (platform === 'ios' || platform === 'android') && orientation === 'horizontal'
    if (process.env.NODE_ENV !== 'production' && horizontalDisclosure) {
      console.warn(
        '[ThestralUI] Accordion native supports vertical disclosure rows. Using the drawn horizontal accordion.'
      )
    }
    const handleKeyDown = composeEventHandlers(props.onKeyDown, (event) => {
      if (isWeb && event.defaultPrevented) return
      const { key, altKey, ctrlKey, metaKey, shiftKey } = event.nativeEvent ?? event
      if (
        altKey ||
        ctrlKey ||
        metaKey ||
        shiftKey ||
        !ACCORDION_KEYS[orientation].includes(key)
      )
        return
      const target = event.target as HTMLElement
      const triggerCollection = getItems().filter((item) => {
        const el = item.ref.current as (HTMLElement & { disabled?: boolean }) | undefined
        if (!el || item.disabled || el.disabled) return false
        if (!isWeb) return true
        if (el.closest('[inert],[hidden],:disabled')) return false
        // Expanded, non-collapsible triggers use aria-disabled to indicate
        // that they cannot be collapsed, but remain keyboard destinations.
        if (
          el.getAttribute('aria-disabled') === 'true' &&
          el.getAttribute('aria-expanded') !== 'true'
        )
          return false
        return (
          el.checkVisibility?.({ visibilityProperty: true }) ??
          getComputedStyle(el).display !== 'none'
        )
      })
      const triggerIndex = triggerCollection.findIndex(
        (item) => item.ref.current === target
      )
      const triggerCount = triggerCollection.length

      if (triggerIndex === -1) return

      // Prevents page scroll while user is navigating
      event.preventDefault()

      let nextIndex = triggerIndex

      switch (key) {
        case 'Home':
          nextIndex = 0
          break
        case 'End':
          nextIndex = triggerCount - 1
          break
        case 'ArrowRight':
        case 'ArrowLeft':
          nextIndex += key === (isDirectionLTR ? 'ArrowRight' : 'ArrowLeft') ? 1 : -1
          break
        case 'ArrowDown':
        case 'ArrowUp':
          nextIndex += key === 'ArrowDown' ? 1 : -1
          break
      }

      const clampedIndex = (nextIndex + triggerCount) % triggerCount
      const next = triggerCollection[clampedIndex]
      if (event.nativeEvent && 'focusedTag' in event.nativeEvent && next.focusNative) {
        next.focusNative()
      } else {
        next.ref.current?.focus()
      }
    })

    return (
      <AccordionImplProvider
        onTriggerKey={handleKeyDown}
        scope={__scopeAccordion}
        native={
          platform && platform !== 'web' && !horizontalDisclosure ? platform : undefined
        }
        disabled={disabled}
        direction={dir}
        orientation={orientation}
      >
        <Collection.Slot scope={__scopeAccordion || ACCORDION_CONTEXT}>
          <YStack
            {...(orientation === 'horizontal' && { flexDirection: 'row' })}
            {...(dir && (isWeb ? { dir } : { direction: dir }))}
            data-orientation={orientation}
            ref={composedRef}
            {...accordionProps}
            {...((isWeb || isAndroid) && {
              onKeyDown: handleKeyDown,
            })}
          />
        </Collection.Slot>
      </AccordionImplProvider>
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * AccordionItem
 * -----------------------------------------------------------------------------------------------*/

const ITEM_NAME = 'AccordionItem'

type AccordionItemContextValue = {
  open?: boolean
  disabled?: boolean
  triggerId: string
  initialControls?: string
  defaultTriggerId?: string
  defaultPanelId?: string
  labelId?: string
  registerLabel: (id: string) => () => void
}
const { Provider: AccordionItemProvider, useStyledContext: useAccordionItemContext } =
  createStyledContext<AccordionItemContextValue>(undefined, ITEM_NAME)
type AccordionItemElement = GetRef<typeof Collapsible>
type CollapsibleProps = React.ComponentPropsWithoutRef<typeof Collapsible>
interface AccordionItemProps extends Omit<
  CollapsibleProps,
  | 'open'
  | 'defaultOpen'
  | 'onOpenChange'
  | 'onLayout'
  | 'native'
  | '__disclosureComponent'
> {
  /**
   * Whether or not an accordion item is disabled from user interaction.
   *
   * @defaultValue false
   */
  disabled?: boolean
  /**
   * A string value for the accordion item. All items within an accordion should use a unique value.
   */
  value: string
}

type ItemPart = Pick<AccordionTriggerProps, 'id' | 'nativeID' | 'asChild'>

function hostId(props: ItemPart & { children?: unknown }) {
  const slot =
    props.asChild && React.isValidElement<ItemPart>(props.children)
      ? props.children.props
      : undefined
  return slot?.id ?? slot?.nativeID ?? props.id ?? props.nativeID
}

// Only inspect the item's own parts. Never descend into a panel's contents
// (which may contain another accordion) or invoke a user's render function.
function linkItemParts(children: React.ReactNode, baseId: string) {
  let label: string | undefined
  const panels: string[] = []
  let composed = false
  function link(child: React.ReactNode): React.ReactNode {
    if (Array.isArray(child)) return React.Children.map(child, link)
    if (!React.isValidElement<ItemPart & { children?: React.ReactNode }>(child))
      return child
    const { type, props } = child
    if (type === React.Fragment || type === AccordionHeader || type === HeightAnimator) {
      return React.cloneElement(child, { children: link(props.children) })
    }
    const name = (type as { staticConfig?: { displayName?: string } }).staticConfig
      ?.displayName
    const authored = hostId(props)
    if (name === 'AccordionTrigger') {
      // Only the first trigger labels the regions. Other triggers retain
      // their own per-instance IDs even in the server document.
      if (label) return child
      label = authored ?? baseId
      return authored ? child : React.cloneElement(child, { id: label })
    }
    if (name === 'AccordionContent') {
      const id = authored ?? `${baseId}-panel-${panels.length}`
      panels.push(id)
      return authored ? child : React.cloneElement(child, { id })
    }
    composed = true
    return child
  }
  const linked = link(children)
  // Opaque wrappers can still use the shared IDs for a single pair.
  const defaultTriggerId = composed && !label ? baseId : undefined
  const defaultPanelId = composed && !panels.length ? `${baseId}-panel-0` : undefined
  return {
    children: linked,
    label: label ?? defaultTriggerId,
    controls: panels.join(' ') || defaultPanelId,
    defaultTriggerId,
    defaultPanelId,
  }
}

/**
 * `AccordionItem` contains all of the parts of a collapsible section inside of an `Accordion`.
 */

const AccordionItem = createRefComponent<
  AccordionItemElement,
  ScopedProps<AccordionItemProps>
>((props: ScopedProps<AccordionItemProps>, forwardedRef) => {
  const { __scopeAccordion, value, ...accordionItemProps } = props
  const accordionContext = useAccordionContext(__scopeAccordion)
  const valueContext = useAccordionValueContext(__scopeAccordion)
  const triggerId = React.useId()
  const parts = React.useMemo(
    () => (isWeb ? linkItemParts(accordionItemProps.children, triggerId) : undefined),
    [accordionItemProps.children, triggerId]
  )
  const [labels, setLabels] = React.useState<string[]>([])
  const initial = labels.length ? undefined : parts
  const registerLabel = React.useCallback((id: string) => {
    setLabels((current) => [...current, id])
    return () => setLabels((current) => current.filter((label) => label !== id))
  }, [])
  const open = valueContext.value.includes(value)
  const disabled = accordionContext.disabled || props.disabled

  return (
    <AccordionItemProvider
      scope={__scopeAccordion}
      open={open}
      disabled={disabled}
      triggerId={triggerId}
      initialControls={open ? initial?.controls : undefined}
      defaultTriggerId={initial?.defaultTriggerId}
      defaultPanelId={initial?.defaultPanelId}
      labelId={labels[0] ?? initial?.label}
      registerLabel={registerLabel}
    >
      <Collapsible
        __disclosureComponent="Accordion"
        native={accordionContext.native}
        {...(accordionContext.native && { dir: accordionContext.direction })}
        data-orientation={accordionContext.orientation}
        data-state={open ? 'open' : 'closed'}
        {...accordionItemProps}
        {...(parts && { children: parts.children })}
        __scopeCollapsible={__scopeAccordion || ACCORDION_CONTEXT}
        ref={forwardedRef}
        disabled={disabled}
        open={open}
        onOpenChange={(open) => {
          if (open) {
            valueContext.onItemOpen(value)
          } else {
            valueContext.onItemClose(value)
          }
        }}
      />
    </AccordionItemProvider>
  )
})

AccordionItem.displayName = ITEM_NAME

/* -------------------------------------------------------------------------------------------------
 * AccordionHeader
 * -----------------------------------------------------------------------------------------------*/

const HEADER_NAME = 'AccordionHeader'

type AccordionHeaderElement = GetRef<typeof H1>
type PrimitiveHeading3Props = React.ComponentPropsWithoutRef<typeof H1>
type AccordionHeaderProps = PrimitiveHeading3Props &
  Pick<GetProps<typeof View>, 'onLayout'>

/**
 * `AccordionHeader` contains the content for the parts of an `AccordionItem` that will be visible
 * whether or not its content is collapsed.
 */
const AccordionHeader = createRefComponent<AccordionHeaderElement, AccordionHeaderProps>(
  (props: ScopedProps<AccordionHeaderProps>, forwardedRef) => {
    const { __scopeAccordion, ...headerProps } = props
    const accordionContext = useAccordionContext(__scopeAccordion)
    const itemContext = useAccordionItemContext(__scopeAccordion)
    // A native row needs a full-width layout host, including the drawn Android trigger.
    if (!isWeb) {
      // The native trigger owns typography. Keep the header's layout, events and
      // accessibility props on the View that replaces the heading.
      const { children, size, unstyled, ...layout } = headerProps
      return (
        <View
          role="heading"
          accessible={false}
          aria-level={1}
          {...(layout as GetProps<typeof View>)}
          ref={forwardedRef}
        >
          {wrapChildrenInText(H1, { children }, { size, unstyled })}
        </View>
      )
    }
    return (
      <H1
        data-orientation={accordionContext.orientation}
        data-state={getState(itemContext.open)}
        data-disabled={itemContext.disabled ? '' : undefined}
        {...headerProps}
        ref={forwardedRef}
      />
    )
  }
)

AccordionHeader.displayName = HEADER_NAME

/* -------------------------------------------------------------------------------------------------
 * AccordionTrigger
 * -----------------------------------------------------------------------------------------------*/

// Unstyled trigger frame: the Collapsible.Trigger behavior only. Theme
// decoration (cursor, background, padding, hover/focus/press color styling)
// lives in the thestralui skin (code/ui/thestralui/src/components/Accordion.tsx).
const AccordionTriggerFrame = styled(Collapsible.Trigger, {
  displayName: 'AccordionTrigger',
})

type AccordionTrigger = GetRef<typeof AccordionTriggerFrame>
type AccordionTriggerProps = GetProps<typeof AccordionTriggerFrame>

/**
 * `AccordionTrigger` is the trigger that toggles the collapsed state of an `AccordionItem`. It
 * should always be nested inside of an `AccordionHeader`.
 */
const AccordionTrigger = createStyledHOC(
  AccordionTriggerFrame,
  function AccordionTrigger(props: ScopedProps<AccordionTriggerProps>, forwardedRef) {
    const { __scopeAccordion, ...triggerProps } = props
    const accordionContext = useAccordionContext(__scopeAccordion)
    const itemContext = useAccordionItemContext(__scopeAccordion)
    const collapsibleContext = useAccordionCollapsibleContext(__scopeAccordion)
    const defaultId = React.useId()
    const labelId = hostId(triggerProps) ?? itemContext.defaultTriggerId ?? defaultId
    const disabled = !!itemContext.disabled || !!triggerProps.disabled
    const [host, setHost] = React.useState<ThestralUIElement | null>(null)
    const ref = useComposedRefs(forwardedRef, isWeb ? undefined : setHost)
    const focusNative = useKeyboardTarget(
      disabled ? null : host,
      accordionContext.orientation === 'horizontal'
        ? 'accordion-horizontal'
        : 'accordion-vertical',
      false,
      isWeb
        ? () => {}
        : (key) => {
            if (disabled || !host) return
            let cancelled = false
            const event = {
              ...key,
              target: host,
              currentTarget: host,
              type: 'keydown',
              nativeEvent: key,
              get defaultPrevented() {
                return cancelled
              },
              preventDefault() {
                cancelled = true
              },
            } as unknown as Parameters<NonNullable<AccordionImplProps['onKeyDown']>>[0]
            triggerProps.onKeyDown?.(event)
            if (!cancelled) accordionContext.onTriggerKey(event)
          }
    )
    const { registerLabel } = itemContext
    useIsomorphicLayoutEffect(() => registerLabel(labelId), [labelId, registerLabel])

    return (
      <Collection.ItemSlot
        scope={__scopeAccordion || ACCORDION_CONTEXT}
        disabled={disabled}
        focusNative={focusNative}
      >
        <AccordionTriggerFrame
          __scopeCollapsible={__scopeAccordion || ACCORDION_CONTEXT}
          aria-disabled={
            (itemContext.open && !collapsibleContext.collapsible) || undefined
          }
          data-orientation={accordionContext.orientation}
          {...(itemContext.initialControls && {
            'aria-controls': itemContext.initialControls,
          })}
          {...triggerProps}
          id={labelId}
          ref={ref}
        />
      </Collection.ItemSlot>
    )
  }
)

// A system disclosure owns its insets and colors. Select the unstyled trigger
// before the skin resolves so the native frame gets only the caller's props.
export function withAccordionTriggerSkin(DrawnTrigger: typeof AccordionTrigger) {
  return createStyledHOC(
    AccordionTrigger,
    function AccordionTriggerSkin(props: ScopedProps<AccordionTriggerProps>, ref) {
      const { native } = useAccordionContext(props.__scopeAccordion)
      const { open } = useAccordionItemContext(props.__scopeAccordion)
      if (isWeb || !native || props.asChild || props.onLongPress) {
        return <DrawnTrigger {...props} ref={ref} />
      }
      // Decide from the rendered label, and pass it through so Collapsible
      // doesn't invoke the render function a second time.
      const content =
        typeof props.children === 'function'
          ? props.children({ open: !!open })
          : props.children
      const Trigger = controlLabel(content, true) ? AccordionTrigger : DrawnTrigger
      return (
        <Trigger {...props} ref={ref}>
          {content}
        </Trigger>
      )
    }
  )
}

/* -------------------------------------------------------------------------------------------------
 * AccordionContent
 * -----------------------------------------------------------------------------------------------*/

// Unstyled content frame: the Collapsible.Content behavior only. Padding and
// background live in the thestralui skin.
const AccordionContentFrame = styled(Collapsible.Content, {
  displayName: 'AccordionContent',
})

type AccordionContentProps = GetProps<typeof AccordionContentFrame>

const AccordionHeightAnimatorContext = React.createContext<string | null>(null)

/**
 * `AccordionContent` contains the collapsible content for an `AccordionItem`.
 */
const AccordionContent = createStyledHOC(
  AccordionContentFrame,
  function AccordionContent(props: ScopedProps<AccordionContentProps>, forwardedRef) {
    const { __scopeAccordion, forceMount, ...contentProps } = props
    const accordionContext = useAccordionContext(__scopeAccordion)
    const itemContext = useAccordionItemContext(__scopeAccordion)
    const scopedContent = {
      __scopeCollapsible: __scopeAccordion || ACCORDION_CONTEXT,
      ...contentProps,
    }
    const heightAnimatorPresent =
      React.useContext(AccordionHeightAnimatorContext) === itemContext.triggerId
    return (
      <AccordionContentFrame
        role="region"
        {...(itemContext.defaultPanelId &&
          !hostId(contentProps) && { id: itemContext.defaultPanelId })}
        aria-labelledby={itemContext.labelId}
        data-orientation={accordionContext.orientation}
        {...scopedContent}
        forceMount={forceMount || heightAnimatorPresent}
        ref={forwardedRef}
      />
    )
  }
)

function measuredHeight(element: ThestralUIElement | null) {
  const host = element as {
    offsetHeight?: number
    getBoundingClientRect?: () => { height: number }
  } | null
  return host?.offsetHeight ?? host?.getBoundingClientRect?.().height
}

const HeightAnimator = createStyledHOC(View, (props, ref) => {
  const itemContext = useAccordionItemContext()
  const { children, transition, ...rest } = props
  const open = !!itemContext.open
  const { animationDriver } = useConfiguration()
  const driver =
    (rest.animatedBy && getConfig().animationDrivers?.[rest.animatedBy]) ||
    animationDriver
  const canAnimate = transition && transition !== 'none' && driver && !driver.isStub

  // height stays auto so open content remains in normal flow at rest. minHeight
  // carries the numeric animation target and remains committed while open, so
  // closing never has to switch an animated key from auto to a number. closing
  // from rest pins the current measurement for one commit before targeting 0.
  const [fixed, setFixed] = React.useState(!open)
  const [pinnedHeight, setPinnedHeight] = React.useState<number | null>(null)
  const pinned = pinnedHeight !== null
  const [contentPresent, setContentPresent] = React.useState(open)
  const [contentHeight, setContentHeight] = React.useState(0)
  const outerRef = React.useRef<ThestralUIElement | null>(null)
  const innerRef = React.useRef<ThestralUIElement | null>(null)
  const composedRef = useComposedRefs(outerRef, ref)
  const lastOuterHeightRef = React.useRef(0)
  const settleTimerRef = React.useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  )
  const prevOpenRef = React.useRef(open)
  const closeRunning = React.useRef(false)

  if (prevOpenRef.current !== open) {
    prevOpenRef.current = open
    clearTimeout(settleTimerRef.current)
    if (open) {
      setContentPresent(true)
    } else if (!canAnimate || lastOuterHeightRef.current < 1) {
      setContentPresent(false)
    }
    if (!fixed) {
      setPinnedHeight(lastOuterHeightRef.current)
      setFixed(true)
    }
  }

  // Flush the pinned pixel height before releasing it. A layout-effect update
  // commits the web close target before a queued task can delay the animation.
  useIsomorphicLayoutEffect(() => {
    if (!pinned) return
    if (isWeb) {
      void (outerRef.current as HTMLElement | null)?.offsetHeight
      setPinnedHeight(null)
      return
    }
    const frame = requestAnimationFrame(() => setPinnedHeight(null))
    return () => cancelAnimationFrame(frame)
  }, [pinned])

  React.useEffect(() => () => clearTimeout(settleTimerRef.current), [])

  function recordContentHeight(naturalHeight: number) {
    if (!open || naturalHeight === contentHeight) return
    if (
      !isWeb &&
      fixed &&
      !pinned &&
      contentHeight > 0 &&
      naturalHeight > contentHeight
    ) {
      // A native child can grow after reaching its open height, before the settle timer fires.
      const outerHeight = measuredHeight(outerRef.current) ?? lastOuterHeightRef.current
      if (Math.abs(outerHeight - contentHeight) < 1) {
        clearTimeout(settleTimerRef.current)
        setFixed(false)
      }
    }
    setContentHeight(naturalHeight)
  }

  // measure the just-mounted content synchronously in the same commit so the
  // open animation retargets immediately instead of waiting a layout-event
  // roundtrip (ResizeObserver on web, an onLayout bridge hop on native — that
  // hop alone costs a few hundred ms on a dev simulator). getBoundingClientRect
  // exists on web elements and on Fabric host components; anywhere it doesn't,
  // the onLayout below still owns measurement.
  useIsomorphicLayoutEffect(() => {
    if (!fixed || !open) return
    const naturalHeight = measuredHeight(innerRef.current)
    // Fabric rounds offsetHeight to whole points. Keep the precise onLayout
    // measurement when the synchronous read is just its rounded equivalent.
    if (!isWeb && naturalHeight && naturalHeight === Math.round(contentHeight)) return
    if (naturalHeight != null && naturalHeight >= 0) recordContentHeight(naturalHeight)
  })

  // Native drivers report update starts in their child layout effects. A
  // transition can be present but have no matching property to animate.
  useIsomorphicLayoutEffect(() => {
    if (open || !contentPresent || pinned) {
      closeRunning.current = false
      return
    }
    if (!canAnimate || (!isWeb && !closeRunning.current)) setContentPresent(false)
  }, [open, contentPresent, pinned, canAnimate])

  const minHeight = pinnedHeight ?? (open ? contentHeight : 0)
  // On a native View, scroll clips just like hidden but lets Yoga measure
  // children independently of the animated height, even when it starts at 0.
  const clippedOverflow = isWeb ? 'hidden' : 'scroll'

  return (
    <View
      ref={composedRef}
      position="relative"
      {...rest}
      transition={fixed && contentPresent ? transition : undefined}
      // Clamp only the block axis during transitions. Keeping the inner
      // view in flow lets it contribute its intrinsic width while measuring.
      height={fixed && contentPresent && canAnimate ? 0 : 'auto'}
      minHeight={minHeight}
      overflow={!open || (fixed && canAnimate) ? clippedOverflow : rest.overflow}
      {...(!open &&
        !contentPresent &&
        (isWeb
          ? { visibility: 'hidden', padding: 0, borderWidth: 0, borderStyle: 'none' }
          : { display: 'none' }))}
      {...(!open && { pointerEvents: 'none', 'aria-hidden': true })}
      onLayout={(event) => {
        props.onLayout?.(event)
        const { nativeEvent } = event
        const outerHeight = nativeEvent.layout.height
        lastOuterHeightRef.current = outerHeight
        if (!open && contentPresent && outerHeight < 1) {
          setContentPresent(false)
        }
        // release to auto shortly after the animated outer stays at the open
        // target: layout events only fire on change, so a quiet 100ms inside
        // the target band means the animation settled (an out-of-band event —
        // a spring overshooting through the target — cancels the release)
        clearTimeout(settleTimerRef.current)
        if (fixed && !pinned && open && contentHeight > 0) {
          // Native layout reports both frames on the same pixel grid. A slow
          // animation can spend several frames one or two pixels short.
          if (Math.abs(outerHeight - contentHeight) < (isWeb ? 1 : 0.01)) {
            settleTimerRef.current = setTimeout(() => setFixed(false), 100)
          }
        }
      }}
      onTransition={(event) => {
        props.onTransition?.(event)
        if (event.cause !== 'update' || prevOpenRef.current || pinned) return
        closeRunning.current = event.phase === 'start'
        if (event.phase === 'end') {
          if (event.finished) setContentPresent(false)
          else if (!isWeb) {
            // A superseded update ends immediately before its replacement
            // starts. Retain the body if that replacement owns the close.
            queueMicrotask(() => {
              if (!prevOpenRef.current && !closeRunning.current) setContentPresent(false)
            })
          }
        }
      }}
    >
      <View
        ref={innerRef}
        position="relative"
        flexShrink={0}
        onLayout={({ nativeEvent }) => recordContentHeight(nativeEvent.layout.height)}
      >
        <AccordionHeightAnimatorContext.Provider
          value={contentPresent ? itemContext.triggerId : null}
        >
          {children}
        </AccordionHeightAnimatorContext.Provider>
      </View>
    </View>
  )
})

/* -----------------------------------------------------------------------------------------------*/

function getState(open?: boolean) {
  return open ? 'open' : 'closed'
}
const Accordion = withStaticProperties(AccordionComponent, {
  Trigger: AccordionTrigger,
  Header: AccordionHeader,
  Content: AccordionContent,
  Item: AccordionItem,
  HeightAnimator: HeightAnimator,
})

export { Accordion }

export type {
  AccordionContentProps,
  AccordionHeaderProps,
  AccordionItemProps,
  AccordionMultipleProps,
  AccordionSingleProps,
  AccordionTriggerProps,
}
