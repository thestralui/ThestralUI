'use client'

import * as React from 'react'
import { nativeControlTarget } from '../../native-control-target'
import { type ComponentSize, stylePieceSymbol } from '../../../styling/types/types'
import { createStyledContext } from '../../../styling/createStyledContext'
import { isThestralUIElement } from '../../../styling/isThestralUIElement'
import { resolveSizing } from '../../../styling/resolveSizing'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { Text } from '../../../styling/types/native-view'
import { style } from '../../../styling/style'
import { styled } from '../../../styling/styled'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { wrapChildrenInText, textParentInlineProps } from '../../typography/text'
import { Tabs as TabsBehavior, useTabsContext } from './index'

export type TabsSize = ComponentSize | boolean

const TabsContext = createStyledContext<{ size?: TabsSize; color?: string }>({
  size: 'md',
  color: undefined,
})

export const TabsFrame = styled(TabsBehavior, {
  displayName: 'Tabs',
  context: TabsContext,
})

const ListState = createStyledContext({ disabled: false, narrow: false })

const TabsListFrame = styled(TabsBehavior.List, {
  displayName: 'TabsList',
})

export const TabsList = createStyledHOC(TabsListFrame, function TabsList(props, ref) {
  const [narrow, setNarrow] = React.useState(false)
  return (
    <ListState.Provider disabled={props.disabled === true} narrow={narrow}>
      <TabsListFrame
        {...props}
        ref={ref}
        onLayout={
          process.env.THESTRALUI_TARGET === 'native'
            ? (event) => {
                const { width } = event.nativeEvent.layout
                setNarrow(width > 0 && width < nativeControlTarget.minimum)
                props.onLayout?.(event)
              }
            : props.onLayout
        }
      />
    </ListState.Provider>
  )
})

const TabsTabFrame = styled(TabsBehavior.Tab, {
  displayName: 'TabsTrigger',
  context: TabsContext,
  variants: {
    unstyled: {
      false: {
        ...(process.env.THESTRALUI_TARGET === 'native' &&
          nativeControlTarget.minimumFrame),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor:
          'background hover:background-hover press:background-press disabled:background/45',
        borderRadius: 0,
        borderWidth: 0,
        cursor: 'pointer',
        flexDirection: 'row',
        flexWrap: 'wrap',
        userSelect: 'none',
        outlineColor: 'focus-visible:outline-color disabled:border-color-disabled',
        outlineStyle: 'focus-visible:solid',
        outlineWidth: 'focus-visible:2px',
        zIndex: 'focus-visible:10',
      },
    },

    size: styled.dynamic<TabsSize>((value, env) => {
      const sizing = resolveSizing(value, env)
      if (!sizing) return
      const { paddingInline, paddingBlock, gap } = sizing
      return { paddingInline, paddingBlock, gap }
    }),

    disabled: {
      true: {
        cursor: 'not-allowed',
        borderColor: 'border-color-disabled',
        color: 'placeholder-color',
      },
    },
  } as const,
  defaultVariants: {
    unstyled: false,
    size: 'md',
  },
})

const TabsTabText = styled(Text, {
  context: TabsContext,
  fontFamily: 'body',
  color: 'color',
  flexShrink: 1,
  overflowWrap: 'anywhere',
  variants: {
    size: styled.dynamic<TabsSize>((value, env) => {
      const sizing = resolveSizing(value, env)
      if (!sizing) return
      return { fontSize: sizing.fontSize, lineHeight: sizing.lineHeight }
    }),
  },
  defaultVariants: {
    size: 'md',
  },
})

// The behavior resolves activeStyle inside activeTheme, after the skin's
// resting palette. Native colors must be resolved there alongside the label.
const selectedIndicator = style({ borderBottomWidth: 2, borderBottomColor: 'color' })
const activeSurface =
  process.env.THESTRALUI_TARGET === 'native'
    ? style({ backgroundColor: 'background' })
    : undefined

function fitTabLabel(child: React.ReactNode): React.ReactNode {
  if (
    React.isValidElement<{ children?: React.ReactNode }>(child) &&
    child.type === React.Fragment
  ) {
    return React.cloneElement(
      child,
      undefined,
      React.Children.map(child.props.children, fitTabLabel)
    )
  }
  if (!isThestralUIElement(child) || !child.type.staticConfig.isText) return child
  return React.cloneElement(child, {
    flexShrink: child.props.flexShrink ?? 1,
    maxWidth: child.props.maxWidth ?? '100%',
  })
}

export const TabsTab = createStyledHOC(
  TabsTabFrame,
  function TabsTab(props, ref) {
    const { children, ...frameProps } = props
    const { value } = useTabsContext(props.__scopeTabs)
    const activeText =
      value === props.value
        ? props.activeStyle?.[stylePieceSymbol]?.styleObject
        : undefined
    const text = Object.fromEntries(
      Object.entries({ ...frameProps, ...activeText }).filter(([key]) =>
        textParentInlineProps.has(key)
      )
    )
    const { disabled: listDisabled, narrow } = ListState.useStyledContext()
    return (
      <TabsTabFrame
        activeStyle={
          props.unstyled
            ? undefined
            : props.activeTheme
              ? activeSurface
              : selectedIndicator
        }
        {...(narrow && !props.unstyled && { minWidth: 0, paddingInline: 0 })}
        {...frameProps}
        disabled={listDisabled || frameProps.disabled}
        ref={ref}
      >
        {wrapChildrenInText(
          TabsTabText,
          {
            ...text,
            size: frameProps.size,
            children:
              process.env.THESTRALUI_TARGET === 'native' &&
              !frameProps.asChild &&
              !props.unstyled
                ? React.Children.map(children, fitTabLabel)
                : children,
          },
          process.env.THESTRALUI_TARGET === 'native' &&
            (frameProps['aria-label'] || frameProps.accessibilityLabel)
            ? { 'aria-hidden': true }
            : undefined
        )}
      </TabsTabFrame>
    )
  },
  { staticConfig: { inlineProps: textParentInlineProps } }
)

export const TabsContent = styled(TabsBehavior.Content, {
  displayName: 'TabsContent',
})

export const Tabs = withStaticProperties(TabsFrame, {
  Frame: TabsBehavior.Frame,
  List: TabsList,
  Tab: TabsTab,
  Content: TabsContent,
})
