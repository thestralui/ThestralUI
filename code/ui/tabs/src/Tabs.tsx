import { useComposedRefs } from '@thestralui/compose-refs'
import { isIos, isWeb as runtimeIsWeb } from '@thestralui/constants'
import {
  controlLabel,
  createStyledHOC,
  type NativeValue,
  shouldRenderNativePlatform,
  styled,
  SystemControlFrame,
  SystemTabs,
  Text,
  View,
} from '@thestralui/core'
import { Group, useGroupItem } from '@thestralui/group'
import { composeEventHandlers, withStaticProperties } from '@thestralui/helpers'
import { RovingFocusGroup, type RovingFocusGroupProps } from '@thestralui/roving-focus'
import {
  makeContentId,
  makeTriggerId,
  useTab,
  useTabContent,
  useTabs,
  useTabsList,
} from '@thestralui/tabs-headless'
import { wrapChildrenInText } from '@thestralui/text'
import type { GetProps, StylePiece, ThestralUIElement } from '@thestralui/web'
import { isEqualShallow, useEvent } from '@thestralui/web'
import * as React from 'react'
import type { LayoutRectangle } from '@thestralui/react-native-types'
import { TabsProvider, useTabsContext } from './StyledContext'

const isWeb =
  process.env.THESTRALUI_TARGET === 'web' ||
  (process.env.THESTRALUI_TARGET !== 'native' && runtimeIsWeb)

const TABS_CONTEXT = 'TabsContext'
const systemTabs = { alignmentInset: isIos ? 1 : undefined }

export const TabsFrame = styled(View, {
  displayName: 'Tabs',
})

// the list is a Group so the tabs read as one connected control: every tab but
// the first drops its connecting border and its interior corners, leaving the
// row rounded only on the outside
export const TabsListFrame = styled(Group, {
  displayName: 'TabsList',
  role: 'tablist',
})

export const TabsTabFrame = styled(View, {
  displayName: 'TabsTrigger',
  role: 'tab',
  flexBasis: 'auto',
  maxWidth: '100%',

  variants: {
    disabled: {
      true: {
        pointerEvents: 'none',
      },
    },
  } as const,
})

export const TabsContentFrame = styled(View, {
  displayName: 'TabsContent',
})

type TabsScopeProps = {
  __scopeTabs?: string
}

type TabsFrameProps = GetProps<typeof TabsFrame>

type TabsExtraProps<Tab = string> = TabsScopeProps & {
  native?: NativeValue<'mobile' | 'ios' | 'android'>
  /** The value for the selected tab, if controlled */
  value?: string
  /** The value of the tab to select by default, if uncontrolled */
  defaultValue?: Tab
  /** A function called when a new tab is selected */
  onValueChange?: (value: Tab) => void
  /**
   * The orientation the tabs are laid out.
   * Mainly so arrow navigation is done accordingly (left & right vs. up & down).
   * @defaultValue horizontal
   */
  orientation?: RovingFocusGroupProps['orientation']
  /** The direction of navigation between tab triggers. */
  dir?: RovingFocusGroupProps['dir']
  /**
   * Whether a tab is activated automatically or manually. Automatic activation is only
   * supported on web; native tabs always activate manually.
   * @defaultValue automatic
   */
  activationMode?: 'automatic' | 'manual'
}

export type TabsProps<Tab = string> = TabsFrameProps & TabsExtraProps<Tab>

type TabsListExtraProps = TabsScopeProps & {
  /** Whether keyboard navigation loops after the first or last trigger. */
  loop?: boolean
  /** Disables every trigger in the list. */
  disabled?: boolean
}

export type TabsListProps = GetProps<typeof TabsListFrame> & TabsListExtraProps

export type InteractionType = 'select' | 'focus' | 'hover'
export type TabLayout = LayoutRectangle
export type TabsTriggerLayout = LayoutRectangle

type TabsTabExtraProps = TabsScopeProps & {
  /** The value selected when this trigger is activated. */
  value: string
  /** Reports the measured trigger rectangle for custom indicators. */
  onInteraction?: (type: InteractionType, layout: TabLayout | null) => void
  /** Custom styles to apply while this trigger is selected. */
  activeStyle?: StylePiece
  /** Theme to apply while this trigger is selected. */
  activeTheme?: string | null
}

export type TabsTabProps = React.ComponentPropsWithoutRef<typeof TabsTabFrame> &
  TabsTabExtraProps

type TabsContentExtraProps = TabsScopeProps & {
  /** The value that selects this content. */
  value: string
  /** Mounts the content even when its value is not selected. */
  forceMount?: boolean
}

export type TabsContentProps = GetProps<typeof TabsContentFrame> & TabsContentExtraProps

type Choice = { value: string; disabled: boolean; labelId?: string; panelId?: string }
const RegisterChoices = React.createContext<
  ((choices: Choice[]) => () => void) | undefined
>(undefined)
const MountedChoices = React.createContext<Choice[]>([])

// A native strip owns all of its choices. A drawn strip may compose them
// through arbitrary children, so register those as individual mounted tabs.
function useChoices(
  selected: string | undefined,
  controlled: boolean,
  select: (value: string) => void
) {
  const [mounted, setMounted] = React.useState<Choice[]>([])
  const register = React.useCallback((choices: Choice[]) => {
    setMounted((current) => [...current, ...choices])
    return () =>
      setMounted((current) => current.filter((item) => !choices.includes(item)))
  }, [])
  const previous = React.useRef<string | undefined>(undefined)
  React.useLayoutEffect(() => {
    if (controlled || selected === undefined) {
      previous.current = undefined
    } else if (mounted.some((item) => !item.panelId && item.value === selected)) {
      previous.current = selected
    } else if (previous.current === selected) {
      const next = mounted.find((item) => !item.panelId && !item.disabled)
      if (next) {
        previous.current = undefined
        select(next.value)
      }
    }
  }, [mounted, selected, controlled, select])
  return { register, mounted }
}

// Native onLayout is local to the immediate parent and excludes transforms.
// Fabric exposes both hosts in one transformed coordinate system.
function nativeTabBounds(
  tab: ThestralUIElement | null,
  list: ThestralUIElement | null | undefined
): TabLayout | undefined {
  if (
    !tab ||
    !list ||
    !('getBoundingClientRect' in tab) ||
    !('getBoundingClientRect' in list)
  )
    return
  const origin = list.getBoundingClientRect()
  const { x, y, width, height } = tab.getBoundingClientRect()
  if (!origin.width || !origin.height || !width || !height) return
  return { x: x - origin.x, y: y - origin.y, width, height }
}

const TabsListContext = React.createContext<{
  disabled: boolean
  listRef?: React.RefObject<ThestralUIElement | null>
  groupScope?: Parameters<typeof useGroupItem>[2]
}>({ disabled: false })

// The platform owns the whole strip. If one trigger needs its own host, keep
// the whole React list so roving focus and custom indicators still work.
function tabOptions(children: React.ReactNode) {
  const options: { value: string; label: string; disabled: boolean; testID?: string }[] =
    []
  let supported = true
  function read(node: React.ReactNode) {
    React.Children.forEach(node, (child) => {
      if (child == null || !supported) return
      if (!React.isValidElement<TabsTabProps>(child)) {
        supported = false
        return
      }
      const { props } = child
      if (child.type === React.Fragment) {
        read(props.children)
        return
      }
      const type = child.type as { staticConfig?: { displayName?: string } }
      const label = controlLabel(props.children)
      if (
        (child.type !== TabsTab && type.staticConfig?.displayName !== 'TabsTrigger') ||
        typeof props.value !== 'string' ||
        !label ||
        props.asChild ||
        props.onInteraction ||
        props.onFocus ||
        props.onBlur ||
        props.onKeyDown ||
        props.onLayout ||
        props.onPress ||
        props.onPressIn ||
        props.onPressOut ||
        props.onLongPress ||
        props.style ||
        props.activeStyle ||
        props.activeTheme
      ) {
        supported = false
        return
      }
      options.push({
        value: props.value,
        label,
        disabled:
          props.disabled === true ||
          props['aria-disabled'] === true ||
          props.accessibilityState?.disabled === true,
        testID: props.testID,
      })
    })
  }
  read(children)
  return supported && options.length ? options : null
}

// The browser registers individual tab hosts. Only a platform strip
// needs to collect and subscribe to a second, whole-list representation.
const useListOptions = isWeb ? () => null : useSystemOptions

function useSystemOptions(
  native: boolean | undefined,
  orientation: TabsProps['orientation'],
  listProps: TabsListProps,
  disabled: boolean
) {
  const register = React.useContext(RegisterChoices)
  const options = React.useMemo(
    () =>
      native && orientation !== 'vertical' && !listProps.asChild && !listProps.render
        ? tabOptions(listProps.children)
        : null,
    [native, orientation, listProps.asChild, listProps.render, listProps.children]
  )
  React.useLayoutEffect(() => {
    if (options)
      return register?.(
        disabled ? options.map((item) => ({ ...item, disabled: true })) : options
      )
  }, [register, options, disabled])

  return options
}

export const TabsList = createStyledHOC(
  TabsListFrame,
  function TabsList(propsIn: TabsListExtraProps, forwardedRef) {
    const props: TabsListProps = propsIn
    const { __scopeTabs, loop = true, disabled = false, ...listProps } = props
    const context = useTabsContext(__scopeTabs)
    const listRef = React.useRef<ThestralUIElement | null>(null)
    const composedListRef = useComposedRefs(forwardedRef, listRef)
    const orientation = listProps.orientation ?? context.orientation
    const { listProps: headlessListProps } = useTabsList({
      orientation,
      disabled,
    })

    const options = useListOptions(context.native, orientation, listProps, disabled)

    if (!isWeb && context.native) {
      const { testID, 'aria-label': ariaLabel, accessibilityLabel, ...frame } = listProps
      if (options) {
        // UIKit extends one point beyond the alignment rectangle.
        return (
          <View
            alignSelf="stretch"
            marginVertical={systemTabs.alignmentInset}
            {...frame}
            asChild
            ref={forwardedRef}
          >
            <SystemControlFrame>
              <SystemTabs
                label={ariaLabel ?? accessibilityLabel ?? ''}
                options={options}
                value={context.value ?? ''}
                direction={context.dir}
                disabled={disabled}
                testID={testID}
                onValueChange={context.onChange}
              />
            </SystemControlFrame>
          </View>
        )
      }
      if (process.env.NODE_ENV !== 'production') {
        console.warn(
          '[ThestralUI] Tabs native requires a horizontal list of text tabs without custom styles, interactions or asChild. Using the drawn list.'
        )
      }
    }

    // Keep Group above the replacement host so its descendant triggers
    // still receive edge placement and disabled state.
    const { render, children, ...frameProps } = listProps
    const customHost = render && !frameProps.asChild
    return (
      <TabsListContext.Provider
        value={{ disabled, listRef, groupScope: (listProps as any).__scopeGroup }}
      >
        <RovingFocusGroup
          __scopeRovingFocusGroup={context.rootScope || TABS_CONTEXT}
          orientation={orientation}
          dir={context.dir}
          loop={loop}
          asChild
        >
          <TabsListFrame
            {...headlessListProps}
            orientation={orientation}
            ref={isWeb ? forwardedRef : composedListRef}
            {...frameProps}
            asChild={customHost ? true : frameProps.asChild}
          >
            {customHost ? <View render={render}>{children}</View> : children}
          </TabsListFrame>
        </RovingFocusGroup>
      </TabsListContext.Provider>
    )
  }
)

type TabHostProps = Pick<TabsTabProps, 'id' | 'nativeID' | 'asChild' | 'children'>
type TabPartProps = TabHostProps & { value?: string; forceMount?: boolean }

// Slot gives its owner's ID precedence over the slotted host's ID.
function authoredId({ id, nativeID, asChild, children }: TabHostProps) {
  if (id != null || nativeID != null) return id ?? nativeID
  if (!isWeb || !asChild || !React.isValidElement<{ id?: string }>(children)) return
  const slotId = children.props.id
  return slotId && !/\s/.test(slotId) ? slotId : undefined
}

// Only the root knows both sides of a declarative tab before registration.
// Look through lists and fragments, leaving composed children to their hosts.
function linkTabs(children: React.ReactNode, baseId: string, selected?: string) {
  const choices: Choice[] = []
  const triggers = new Map<string, number>()
  let composed = false
  function visit(child: React.ReactNode): React.ReactNode {
    if (Array.isArray(child)) return React.Children.map(child, visit)
    if (!React.isValidElement<TabPartProps>(child)) return child
    const type = child.type as { staticConfig?: { displayName?: string } }
    const name = type.staticConfig?.displayName
    const { props } = child
    if (child.type === React.Fragment || name === 'TabsList') {
      return React.cloneElement(child, undefined, visit(props.children))
    }
    if (name !== 'TabsTrigger' && name !== 'TabsContent') {
      composed = true
      return child
    }
    const { value } = props
    if (typeof value !== 'string') return child
    if (name === 'TabsTrigger') {
      // Mirrored lists share the panel but need distinct label targets.
      const index = triggers.get(value) ?? 0
      triggers.set(value, index + 1)
      const labelId =
        authoredId(props) ?? makeTriggerId(index ? `${baseId}-${index}` : baseId, value)
      choices.push({ value, disabled: false, labelId })
      return React.cloneElement(child, { id: labelId })
    }
    if (name === 'TabsContent' && (props.forceMount || selected === value)) {
      const panelId = authoredId(props) ?? makeContentId(baseId, value)
      choices.push({ value, disabled: false, panelId })
    }
    return child
  }
  const linked = visit(children)
  // A wrapper can hide a panel from the root. Use the headless pair's
  // default until the mounted hosts supply their actual IDs.
  if (
    composed &&
    selected !== undefined &&
    !choices.some((choice) => choice.value === selected && choice.panelId)
  ) {
    choices.push({
      value: selected,
      disabled: false,
      panelId: makeContentId(baseId, selected),
    })
  }
  return { children: linked, choices }
}

export const TabsTab = createStyledHOC(
  TabsTabFrame,
  function TabsTab(propsIn: TabsTabExtraProps, forwardedRef) {
    const props: TabsTabProps = propsIn
    const {
      __scopeTabs,
      value,
      disabled: disabledProp,
      onInteraction,
      activeStyle,
      activeTheme,
      onLayout,
      onMouseEnter,
      onMouseLeave,
      onPress,
      onKeyDown,
      onFocus,
      onBlur,
      ...triggerProps
    } = props
    const context = useTabsContext(__scopeTabs)
    const {
      disabled: listDisabled,
      groupScope,
      listRef,
    } = React.useContext(TabsListContext)
    // interaction logic needs one boolean; a conditional flat value (clause
    // string or object) can't drive focus/activation, so only literal true counts
    const disabled =
      listDisabled ||
      disabledProp === true ||
      props['aria-disabled'] === true ||
      props.accessibilityState?.disabled === true
    // the list is a Group, so this drops the connecting border and the interior
    // corners on every tab but the first
    const groupItemProps = useGroupItem({ disabled }, undefined, groupScope)
    const { isSelected, tabProps } = useTab({
      ...context,
      value,
      selectedValue: context.value,
      keyboardNavigation: false,
      disabled,
    })
    const [layout, setLayout] = React.useState<TabLayout | null>(null)
    const [host, setHost] = React.useState<ThestralUIElement | null>(null)
    const nativeTrigger = React.useRef<ThestralUIElement | null>(null)
    const triggerRef = useComposedRefs(forwardedRef, isWeb ? setHost : nativeTrigger)
    const subscribed = !!onInteraction
    const emitInteraction = useEvent(onInteraction)
    // A transform or wrapper can move without firing another trigger onLayout.
    React.useLayoutEffect(() => {
      if (isWeb || !layout || !subscribed) return
      const next = nativeTabBounds(nativeTrigger.current, listRef?.current)
      if (next && !isEqualShallow(layout, next)) setLayout(next)
    }, [layout, subscribed, listRef, props, context])
    // Focus can arrive before the first layout, and a removed host need not
    // send blur or mouseleave. Keep each interaction until its own end.
    const active = React.useRef({ focus: false, hover: false })
    React.useLayoutEffect(() => {
      if (!layout || !subscribed) return
      if (active.current.focus) emitInteraction('focus', layout)
      if (active.current.hover) emitInteraction('hover', layout)
    }, [layout, subscribed, emitInteraction])
    React.useLayoutEffect(() => {
      const current = active.current
      return () => {
        if (current.focus) emitInteraction('focus', null)
        if (current.hover) emitInteraction('hover', null)
      }
    }, [emitInteraction])

    const register = React.useContext(RegisterChoices)
    const choices = React.useContext(MountedChoices)
    const instanceId = React.useId()
    const labelId =
      authoredId(triggerProps) ??
      (isWeb && !choices.some((choice) => choice.value === value && choice.labelId)
        ? tabProps.id
        : makeTriggerId(instanceId, value))
    const panelId = choices.find((item) => item.value === value && item.panelId)?.panelId
    React.useLayoutEffect(
      () => register?.([{ value, disabled, labelId }]),
      [register, value, disabled, labelId]
    )

    const { registerTrigger, unregisterTrigger } = context
    React.useEffect(() => {
      registerTrigger()
      return unregisterTrigger
    }, [registerTrigger, unregisterTrigger])

    React.useEffect(() => {
      if (!host || !isWeb) return

      const element = host as unknown as HTMLElement
      const list =
        element.closest<HTMLElement>('[role="tablist"]') ?? element.parentElement
      if (!list) return
      function updateTriggerSize() {
        if (!list) return
        const origin = list.getBoundingClientRect()
        const rect = element.getBoundingClientRect()
        const next = element.getClientRects().length
          ? {
              width: rect.width,
              height: rect.height,
              x: rect.left - origin.left,
              y: rect.top - origin.top,
            }
          : {
              width: element.offsetWidth,
              height: element.offsetHeight,
              x: element.offsetLeft,
              y: element.offsetTop,
            }
        setLayout((previous) =>
          previous && isEqualShallow(previous, next) ? previous : next
        )
      }
      updateTriggerSize()
      const observer = new ResizeObserver(updateTriggerSize)
      observer.observe(element)
      if (!subscribed) return () => observer.disconnect()
      observer.observe(list)
      const positions = new MutationObserver(updateTriggerSize)
      positions.observe(list, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'style'],
      })
      // Sticky tabs move in the viewport without changing their layout box.
      const doc = list.ownerDocument
      doc.addEventListener('scroll', updateTriggerSize, true)
      list.addEventListener('transitionend', updateTriggerSize)
      list.addEventListener('animationend', updateTriggerSize)
      return () => {
        doc.removeEventListener('scroll', updateTriggerSize, true)
        list.removeEventListener('transitionend', updateTriggerSize)
        list.removeEventListener('animationend', updateTriggerSize)
        positions.disconnect()
        observer.disconnect()
      }
    }, [host, context.triggersCount, subscribed])

    React.useLayoutEffect(() => {
      if (isSelected) return () => emitInteraction('select', null)
    }, [isSelected, emitInteraction])

    React.useEffect(() => {
      if (isSelected && layout && subscribed) {
        emitInteraction('select', layout)
      }
    }, [emitInteraction, isSelected, layout, subscribed])

    return (
      <RovingFocusGroup.Item
        __scopeRovingFocusGroup={context.rootScope || TABS_CONTEXT}
        asChild
        tabIndex={disabled ? -1 : 0}
        onKeyDown={isWeb ? undefined : onKeyDown}
        active={isSelected}
      >
        <TabsTabFrame
          onLayout={
            isWeb
              ? onLayout
              : composeEventHandlers(onLayout, (event) => {
                  setLayout(
                    nativeTabBounds(nativeTrigger.current, listRef?.current) ??
                      event.nativeEvent.layout
                  )
                })
          }
          onMouseEnter={composeEventHandlers(onMouseEnter, () => {
            active.current.hover = true
            if (layout) {
              emitInteraction('hover', layout)
            }
          })}
          onMouseLeave={composeEventHandlers(onMouseLeave, () => {
            active.current.hover = false
            emitInteraction('hover', null)
          })}
          {...tabProps}
          theme={isSelected ? (activeTheme ?? null) : null}
          {...groupItemProps}
          {...triggerProps}
          id={labelId}
          {...(isWeb && { 'aria-controls': panelId })}
          // after triggerProps so active styles beat base styles from styled() skins
          style={[triggerProps.style, isSelected && activeStyle]}
          ref={triggerRef}
          onPress={composeEventHandlers(onPress, tabProps.onPress as any)}
          onKeyDown={
            isWeb ? composeEventHandlers(onKeyDown, tabProps.onKeyDown) : undefined
          }
          // emit the focus interaction before activating, matching the order
          // the indicator animations were built against
          onFocus={composeEventHandlers(
            onFocus,
            composeEventHandlers(() => {
              active.current.focus = true
              if (layout) {
                emitInteraction('focus', layout)
              }
            }, tabProps.onFocus)
          )}
          onBlur={composeEventHandlers(onBlur, () => {
            active.current.focus = false
            emitInteraction('focus', null)
          })}
        >
          {isWeb || triggerProps.asChild
            ? triggerProps.children
            : wrapChildrenInText(Text, { children: triggerProps.children })}
        </TabsTabFrame>
      </RovingFocusGroup.Item>
    )
  }
)

export const TabsContent = createStyledHOC(
  TabsContentFrame,
  function TabsContent(propsIn: TabsContentExtraProps, forwardedRef) {
    const props: TabsContentProps = propsIn
    const { __scopeTabs, value, forceMount, ...contentProps } = props
    const context = useTabsContext(__scopeTabs)
    const choices = React.useContext(MountedChoices)
    const labelId = choices.find(
      (choice) => choice.value === value && choice.labelId
    )?.labelId
    const {
      isSelected,
      shouldMount,
      contentProps: headlessContentProps,
    } = useTabContent({
      ...context,
      value,
      selectedValue: context.value,
      forceMount,
    })

    const register = React.useContext(RegisterChoices)
    const panelId = authoredId(contentProps) ?? headlessContentProps.id
    React.useLayoutEffect(() => {
      if (isWeb && shouldMount) return register?.([{ value, disabled: false, panelId }])
    }, [value, register, shouldMount, panelId])
    const selectedTriggerId = choices.find(
      (item) => item.value === context.value && item.labelId
    )?.labelId
    const restoreFocus = React.useRef<Document | null>(null)
    React.useLayoutEffect(() => {
      const doc = restoreFocus.current
      if (!doc || isSelected) return
      restoreFocus.current = null
      if (doc.activeElement === doc.body && context.value) {
        doc
          .getElementById(
            selectedTriggerId ?? makeTriggerId(context.baseId, context.value)
          )
          ?.focus()
      }
    }, [isSelected, context.value, context.baseId, selectedTriggerId])
    if (!shouldMount) {
      return null
    }

    return (
      <TabsContentFrame
        key={value}
        {...headlessContentProps}
        {...(labelId && { 'aria-labelledby': labelId })}
        {...contentProps}
        {...(isWeb && { id: panelId })}
        {...(!isSelected && { display: 'none' as const, 'aria-hidden': true })}
        {...(isWeb && {
          onFocusCapture: (event: React.SyntheticEvent | { currentTarget: unknown }) => {
            restoreFocus.current = (event.currentTarget as HTMLElement).ownerDocument
            ;(contentProps as any).onFocusCapture?.(event)
          },
          onBlurCapture: (event: React.SyntheticEvent | { currentTarget: unknown }) => {
            restoreFocus.current = null
            ;(contentProps as any).onBlurCapture?.(event)
          },
        })}
        ref={forwardedRef}
      >
        {isWeb || contentProps.asChild
          ? contentProps.children
          : wrapChildrenInText(Text, { children: contentProps.children })}
      </TabsContentFrame>
    )
  }
)

const TabsComponent = createStyledHOC(
  TabsFrame,
  function Tabs(propsIn: TabsExtraProps, forwardedRef) {
    const props: TabsProps = propsIn
    const {
      __scopeTabs,
      native,
      value,
      onValueChange,
      defaultValue,
      orientation,
      dir,
      activationMode,
      ...tabsProps
    } = props
    const {
      setValue,
      direction,
      directionOverride,
      tabsProps: headlessTabsProps,
      ...context
    } = useTabs({ value, onValueChange, defaultValue, orientation, dir, activationMode })

    const { register, mounted } = useChoices(context.value, value !== undefined, setValue)
    const declared = React.useMemo(
      () =>
        isWeb ? linkTabs(tabsProps.children, context.baseId, context.value) : undefined,
      [tabsProps.children, context.baseId, context.value]
    )
    const platform = !isWeb && shouldRenderNativePlatform(native)
    const nativeTabs = platform === 'ios' || platform === 'android'
    // Leave web direction inherited unless the tab owner or a provider sets it.
    const tabDirection = isWeb || nativeTabs ? directionOverride : direction
    const frame = (
      <TabsFrame
        direction={tabDirection}
        {...headlessTabsProps}
        {...tabsProps}
        ref={forwardedRef}
      >
        {declared ? declared.children : tabsProps.children}
      </TabsFrame>
    )
    return (
      <TabsProvider
        scope={__scopeTabs}
        rootScope={__scopeTabs}
        {...context}
        native={nativeTabs}
        onChange={setValue}
        dir={tabDirection}
      >
        <RegisterChoices.Provider value={register}>
          <MountedChoices.Provider
            value={mounted.length || !declared ? mounted : declared.choices}
          >
            {frame}
          </MountedChoices.Provider>
        </RegisterChoices.Provider>
      </TabsProvider>
    )
  }
)

export const Tabs = withStaticProperties(TabsComponent, {
  Frame: TabsFrame,
  List: TabsList,
  Tab: TabsTab,
  Content: TabsContent,
})
