import { nativeControlTarget } from '@thestralui/helpers-thestralui'
import { controlTextSize } from '@thestralui/helpers-thestralui/controlTextSize'
import {
  type ComponentSize,
  createStyledContext,
  defaultSizing,
  createStyledHOC,
  Text,
  style,
  styled,
  withStaticProperties,
} from '@thestralui/core'
import { wrapChildrenInText } from '@thestralui/text'
import { Tabs as TabsBehavior } from '@thestralui/tabs'

export type TabsSize = ComponentSize | boolean

const TabsContext = createStyledContext<{ size?: TabsSize; color?: string }>({
  size: 'md',
  color: undefined,
})

type SizeName = keyof typeof defaultSizing.sizes
type Rung = (typeof defaultSizing.sizes)[SizeName]
function tabSize({ paddingInline, paddingBlock, gap }: Rung) {
  return { paddingInline, paddingBlock, gap }
}
const tabsTabSize = {} as Record<SizeName | 'true', ReturnType<typeof tabSize>>
for (const key of Object.keys(defaultSizing.sizes) as SizeName[]) {
  tabsTabSize[key] = tabSize(defaultSizing.sizes[key])
}
tabsTabSize.true = tabsTabSize.md

export const TabsFrame = styled(TabsBehavior, {
  displayName: 'Tabs',
  context: TabsContext,
})

const ListState = createStyledContext({ disabled: false })

const TabsListFrame = styled(TabsBehavior.List, {
  displayName: 'TabsList',
})

export const TabsList = createStyledHOC(TabsListFrame, function TabsList(props, ref) {
  return (
    <ListState.Provider disabled={props.disabled === true}>
      <TabsListFrame {...props} ref={ref} />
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
        flexWrap: 'nowrap',
        userSelect: 'none',
        outlineColor: 'focus-visible:outline-color disabled:border-color-disabled',
        outlineStyle: 'focus-visible:solid',
        outlineWidth: 'focus-visible:2px',
        zIndex: 'focus-visible:10',
      },
    },

    size: tabsTabSize,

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
    size: controlTextSize,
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

export const TabsTab = createStyledHOC(TabsTabFrame, function TabsTab(props, ref) {
  const { children, ...frameProps } = props
  const { disabled: listDisabled } = ListState.useStyledContext()
  return (
    <TabsTabFrame
      activeStyle={
        props.unstyled ? undefined : props.activeTheme ? activeSurface : selectedIndicator
      }
      {...frameProps}
      disabled={listDisabled || frameProps.disabled}
      ref={ref}
    >
      {wrapChildrenInText(
        TabsTabText,
        { children },
        process.env.THESTRALUI_TARGET === 'native' &&
          (frameProps['aria-label'] || frameProps.accessibilityLabel)
          ? { 'aria-hidden': true }
          : undefined
      )}
    </TabsTabFrame>
  )
})

export const TabsContent = styled(TabsBehavior.Content, {
  displayName: 'TabsContent',
})

export const Tabs = withStaticProperties(TabsFrame, {
  Frame: TabsBehavior.Frame,
  List: TabsList,
  Tab: TabsTab,
  Content: TabsContent,
})
