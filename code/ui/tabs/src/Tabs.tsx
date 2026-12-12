import { composeRefs } from '@thestralui/compose-refs'
import { isWeb } from '@thestralui/constants'
import { createStyledHOC, styled, View } from '@thestralui/core'
import { Group, useGroupItem } from '@thestralui/group'
import { composeEventHandlers, withStaticProperties } from '@thestralui/helpers'
import { RovingFocusGroup, type RovingFocusGroupProps } from '@thestralui/roving-focus'
import { useTab, useTabContent, useTabs, useTabsList } from '@thestralui/tabs-headless'
import type { GetProps, StylePiece, ThestralUIElement } from '@thestralui/web'
import { isEqualShallow, useEvent } from '@thestralui/web'
import * as React from 'react'
import type { LayoutRectangle } from '@thestralui/react-native-types'
import { TabsProvider, useTabsContext } from './StyledContext'

const TABS_CONTEXT = 'TabsContext'

export const TabsFrame = styled(View, {
  displayName: 'Tabs',
})

// the list is a Group so the tabs read as one connected control: every tab but
// the first drops its connecting border and its interior corners, leaving the
// row rounded only on the outside
export const TabsListFrame = styled(Group, {
  displayName: 'TabsList',
  role: 'tablist',
}).resolve(({ orientation }, { largeText }) =>
  largeText && orientation === 'horizontal' ? { flexWrap: 'wrap' } : undefined
)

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

const TabsListDisabledContext = React.createContext(false)

export const TabsList = createStyledHOC(
  TabsListFrame,
  function TabsList(propsIn: TabsListExtraProps, forwardedRef) {
    const props: TabsListProps = propsIn
    const { __scopeTabs, loop = true, disabled = false, ...listProps } = props
    const context = useTabsContext(__scopeTabs)
    const { listProps: headlessListProps } = useTabsList({
      orientation: context.orientation,
      disabled,
    })

    return (
      <TabsListDisabledContext.Provider value={disabled}>
        <RovingFocusGroup
          __scopeRovingFocusGroup={__scopeTabs || TABS_CONTEXT}
          orientation={context.orientation}
          dir={context.dir}
          loop={loop}
          asChild
        >
          <TabsListFrame
            {...headlessListProps}
            orientation={context.orientation}
            ref={forwardedRef}
            {...listProps}
          />
        </RovingFocusGroup>
      </TabsListDisabledContext.Provider>
    )
  }
)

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
    const listDisabled = React.useContext(TabsListDisabledContext)
    // interaction logic needs one boolean; a conditional flat value (clause
    // string or object) can't drive focus/activation, so only literal true counts
    const disabled = (disabledProp ?? listDisabled) === true
    // the list is a Group, so this drops the connecting border and the interior
    // corners on every tab but the first
    const groupItemProps = useGroupItem({ disabled })
    const { isSelected, tabProps } = useTab({
      ...context,
      value,
      selectedValue: context.value,
      disabled,
    })
    const [layout, setLayout] = React.useState<TabLayout | null>(null)
    const triggerRef = React.useRef<ThestralUIElement>(null)
    const emitInteraction = useEvent(onInteraction)

    const { registerTrigger, unregisterTrigger } = context
    React.useEffect(() => {
      registerTrigger()
      return unregisterTrigger
    }, [registerTrigger, unregisterTrigger])

    React.useEffect(() => {
      if (!triggerRef.current || !isWeb) return

      const element = triggerRef.current as unknown as HTMLElement

      function updateTriggerSize() {
        const next = {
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
      // x and y are offsets within the offsetParent, so they go stale whenever
      // that box changes even though the tab itself never resizes. a window
      // resize that only reflows the list is exactly that case, and it left a
      // roving indicator sitting at the old position until something unrelated
      // happened to resize a tab.
      const offsetParent = element.offsetParent
      if (offsetParent) {
        observer.observe(offsetParent)
      }

      return () => observer.disconnect()
    }, [context.triggersCount])

    React.useEffect(() => {
      if (isSelected && layout) {
        emitInteraction('select', layout)
      }
    }, [emitInteraction, isSelected, layout])

    return (
      <RovingFocusGroup.Item
        __scopeRovingFocusGroup={__scopeTabs || TABS_CONTEXT}
        asChild
        tabIndex={disabled ? -1 : 0}
        active={isSelected}
      >
        <TabsTabFrame
          onLayout={
            isWeb
              ? onLayout
              : composeEventHandlers(onLayout, (event) => {
                  setLayout(event.nativeEvent.layout)
                })
          }
          onMouseEnter={composeEventHandlers(onMouseEnter, () => {
            if (layout) {
              emitInteraction('hover', layout)
            }
          })}
          onMouseLeave={composeEventHandlers(onMouseLeave, () => {
            emitInteraction('hover', null)
          })}
          {...tabProps}
          theme={isSelected ? (activeTheme ?? null) : null}
          {...groupItemProps}
          {...triggerProps}
          // after triggerProps so active styles beat base styles from styled() skins
          style={[triggerProps.style, isSelected && activeStyle]}
          ref={composeRefs(forwardedRef, triggerRef)}
          onPress={composeEventHandlers(onPress, tabProps.onPress as any)}
          {...(isWeb && {
            onKeyDown: composeEventHandlers(onKeyDown, tabProps.onKeyDown),
            // emit the focus interaction before activating, matching the order
            // the indicator animations were built against
            onFocus: composeEventHandlers(
              onFocus,
              composeEventHandlers(() => {
                if (layout) {
                  emitInteraction('focus', layout)
                }
              }, tabProps.onFocus)
            ),
            onBlur: composeEventHandlers(onBlur, () => {
              emitInteraction('focus', null)
            }),
          })}
        />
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
    const { shouldMount, contentProps: headlessContentProps } = useTabContent({
      ...context,
      value,
      selectedValue: context.value,
      forceMount,
    })

    if (!shouldMount) {
      return null
    }

    return (
      <TabsContentFrame
        key={value}
        // @ts-ignore hidden is a web-only accessibility attribute
        {...headlessContentProps}
        {...contentProps}
        ref={forwardedRef}
      />
    )
  }
)

const TabsComponent = createStyledHOC(
  TabsFrame,
  function Tabs(propsIn: TabsExtraProps, forwardedRef) {
    const props: TabsProps = propsIn
    const {
      __scopeTabs,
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
      tabsProps: headlessTabsProps,
      ...context
    } = useTabs({ value, onValueChange, defaultValue, orientation, dir, activationMode })

    return (
      <TabsProvider scope={__scopeTabs} {...context} onChange={setValue} dir={direction}>
        <TabsFrame
          direction={direction}
          {...headlessTabsProps}
          {...tabsProps}
          ref={forwardedRef}
        />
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
