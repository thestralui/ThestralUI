import { createTabRouter } from '../../src/adapters/tabRouter'
import { createStackAdapter } from '../../src/adapters/stackRouter'
import { screenHosts } from '../../../../packages/integrations/system-ui/react-native-screens/src/navigation.native'
import { isSystemGlassPlatform } from '@thestralui/glass'
import { useNativeNavigationTheme } from '@thestralui/native-nav-theme'
import {
  NavigationBar,
  NavigationHeaderCircle,
  NavigationSearchField,
  NavigationStack,
  NavigationStackProvider,
  NavigationToolbar,
  type NavigationStackHosts as StackBindings,
  type NavigationItem,
} from '@thestralui/native-nav-theme/stack'
import {
  NavigationAccessoryButton,
  NavigationScrollContent,
  NavigationScreenProvider,
  NavigationTabs,
  type NavigationTab,
  type TabRouter as TabBindings,
} from '@thestralui/native-nav-theme/tabs'
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
} from 'react'
import { PixelRatio, Platform, Text, View } from 'react-native'
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context'
import { Path, Svg } from 'react-native-svg'
import { Sheet } from 'thestralui'

import {
  books,
  LibraryDocument,
  readingTitles,
  ReadingList,
  useDocumentColors,
} from './BookDocument'
import { FixtureArtwork, MaterialBookRow, MaterialLabel } from './FixtureArtwork'
import type { navigationCases } from '../../../../tests/visual/native/roster'

// The package also accepts unadapted Expo hosts. The harness supplies its own bindings.
type NavigationStackHosts = Extract<StackBindings, { Navigator: unknown }>
type TabRouter = Extract<TabBindings, { material: unknown }>
type IconProps = React.ComponentProps<
  typeof import('expo-router/native-tabs').NativeTabs.Trigger.Icon
>
export type SFSymbol = Extract<Extract<IconProps, { sf?: unknown }>['sf'], string>

// Keep the private package bindings together at the application entry.
export type {
  StackBindings,
  TabBindings,
  NavigationStackHosts,
  NavigationItem,
  TabRouter,
  useNativeNavigationTheme,
  NavigationScreenProvider,
}

type Case = (typeof navigationCases)[number]
type Props = { name: Case }
const ReviewContext = createContext(false)
const noop = () => {}
const tabs: NavigationTab[] = [
  {
    name: 'index',
    label: 'Library',
    symbol: 'books.vertical',
    selectedSymbol: 'books.vertical.fill',
  },
  { name: 'saved', label: 'Saved', symbol: 'bookmark', badge: 3 },
  { name: 'search', label: 'Search', symbol: 'magnifyingglass' },
]

const artwork: Record<string, string> = {
  index: 'M3 4v16m5-16v16m5-16 4 16M2 8h7m5 0 5-1 3 12-5 1',
  saved: 'M6 3h12v18l-6-4-6 4z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  share: 'M12 16V3m-5 5 5-5 5 5M5 12v9h14v-9',
  edit: 'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',
  back: 'M20 12H4m7-7-7 7 7 7',
  add: 'M12 4v16M4 12h16',
}

function Icon({ name, color }: { name: string; color: string }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Path
        d={artwork[name]}
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  )
}

// Android's ViewGroup measures each child and each inset separately in pixels.
const dp = (value: number) => PixelRatio.roundToNearestPixel(value)

function Library({ name }: Props) {
  const review = useContext(ReviewContext)
  const colors = useDocumentColors()
  return (
    <NavigationScrollContent>
      <LibraryDocument
        testID={`nav-content-${name}`}
        transparent={Platform.OS === 'android' && name === 'NavigationSearchField'}
      >
        {review
          ? undefined
          : books.map((title, index) =>
              FixtureArtwork ? (
                <FixtureArtwork
                  key={title}
                  kind="book"
                  text={title}
                  ink={colors.text}
                  bookColor={colors.books[index % colors.books.length]}
                  ruleColor={colors.border}
                  style={{ height: 75 }}
                />
              ) : MaterialBookRow ? (
                <MaterialBookRow
                  key={title}
                  text={title}
                  bookColor={colors.books[index % colors.books.length]}
                  style={{ height: 2 * dp(16) + dp(42) + dp(1) }}
                />
              ) : null
            )}
      </LibraryDocument>
    </NavigationScrollContent>
  )
}

function NavigationPage({ name }: Props) {
  const {
    theme: { colors },
  } = useNativeNavigationTheme()
  const icon = (key: string) => <Icon name={key} color={colors.text} />
  const [value, change] = useState('')
  const largeTitle = name === 'NavigationLargeTitle'
  const document = useDocumentColors()
  const page = (
    <>
      {name !== 'NavigationToolbar' && (
        <NavigationBar
          title="Library"
          backButtonDisplayMode="minimal"
          backgroundColor={Platform.OS === 'ios' ? 'transparent' : undefined}
          largeTitle={largeTitle}
          back={
            largeTitle
              ? undefined
              : { id: 'back', label: 'Back', icon: icon('back'), onPress: noop }
          }
          trailing={[
            {
              id: 'add',
              label: 'Add',
              icon: icon('add'),
              systemImage: 'plus',
              onPress: noop,
            },
          ]}
        />
      )}
      {name === 'NavigationSearchField' && (
        <NavigationSearchField
          testID="nav-search"
          autoFocus
          label="Search"
          placeholder="Search the library"
          placement="stacked"
          hideWhenScrolling={false}
          obscureBackground={false}
          autoCorrect={false}
          spellCheck={false}
          value={value}
          onChangeText={change}
        />
      )}
      <Library name={name} />
      {name === 'NavigationToolbar' && (
        <NavigationToolbar
          groups={[
            [
              {
                id: 'share',
                label: 'Share',
                icon: icon('share'),
                systemImage: 'square.and.arrow.up',
                onPress: noop,
              },
              {
                id: 'save',
                label: 'Save',
                icon: icon('saved'),
                systemImage: 'bookmark',
                onPress: noop,
              },
            ],
            [
              {
                id: 'edit',
                label: 'Edit',
                icon: icon('edit'),
                systemImage: 'square.and.pencil',
                onPress: noop,
              },
            ],
          ]}
        />
      )}
    </>
  )
  // The Android stack places a transparent toolbar over its route. Carry
  // the document surface through the app bar and system insets as well.
  return Platform.OS === 'android' ? (
    <View style={{ flex: 1, backgroundColor: document.background }}>{page}</View>
  ) : (
    page
  )
}

function LibraryTabs({ name, router }: Props & { router: TabRouter }) {
  const {
    theme: { colors },
  } = useNativeNavigationTheme()
  return (
    <NavigationTabs
      router={router}
      minimizeBehavior="never"
      items={tabs.map((tab) => ({
        ...tab,
        renderIcon: ({ focused }) => (
          <Icon name={tab.name} color={focused ? colors.primary : colors.text} />
        ),
      }))}
      accessory={
        name === 'NavigationAccessoryButton' && (
          <NavigationAccessoryButton
            symbol="plus"
            label="Add"
            onPress={noop}
            icon={<Icon name="add" color={colors.card} />}
          />
        )
      }
    />
  )
}

// Supply real Expo Router screen hosts in a tiny in-memory route tree. Fix the
// initial route so a URL used to select the fixture cannot also push a screen.
function RouterNavigation({ name }: Props) {
  const { ExpoRoot, Stack, useRouter } =
    require('expo-router') as typeof import('expo-router')
  const context = useMemo(() => {
    const { ThemeProvider, useIsFocused } =
      require('expo-router/react-navigation') as typeof import('expo-router/react-navigation')
    const detail =
      Platform.OS === 'ios' &&
      (name === 'NavigationBar' || name === 'NavigationSearchField')
    const hosts = createStackAdapter<SFSymbol>({
      Stack,
      ThemeProvider,
      useIsFocused,
      useIsFirstRoute: () => !detail,
    })
    const routes: Record<
      string,
      { default: ComponentType } | { redirectSystemPath: () => null }
    > = {
      // The visual harness owns all incoming fixture links.
      './+native-intent.tsx': { redirectSystemPath: () => null },
    }
    if (name === 'NavigationTabs' || name === 'NavigationAccessoryButton') {
      const { Tabs } =
        require('expo-router/js-tabs') as typeof import('expo-router/js-tabs')
      const { NativeTabs } =
        require('expo-router/native-tabs') as typeof import('expo-router/native-tabs')
      const router = createTabRouter<SFSymbol>({ Tabs, NativeTabs })
      routes['./_layout.tsx'] = {
        default: () => <LibraryTabs name={name} router={router} />,
      }
      for (const tab of tabs) {
        routes[`./${tab.name}.tsx`] = { default: () => <Library name={name} /> }
      }
    } else {
      routes['./_layout.tsx'] = {
        default: () => (
          <NavigationStackProvider value={hosts}>
            <NavigationStack
              screens={detail ? ['index', 'library'] : ['index']}
              reducedMotion
            />
          </NavigationStackProvider>
        ),
      }
      const page = { default: () => <NavigationPage name={name} /> }
      if (detail) {
        // A native back item belongs to the previous navigation item.
        routes['./index.tsx'] = {
          default: function Previous() {
            const router = useRouter()
            useEffect(() => {
              router.push('/library' as never)
            }, [router])
            return (
              <Stack.Screen
                options={{ title: 'Back', headerBackButtonDisplayMode: 'minimal' }}
              />
            )
          },
        }
        routes['./library.tsx'] = page
      } else routes['./index.tsx'] = page
    }
    return Object.assign((id: string) => routes[id], {
      keys: () => Object.keys(routes),
      resolve: (id: string) => id,
      id: name,
    })
  }, [name, Stack, useRouter])
  return (
    <NavigationScreenProvider value={screenHosts}>
      <ExpoRoot location="/" context={context} />
    </NavigationScreenProvider>
  )
}

function ReadingListLabel({
  title,
  heading,
  color,
}: {
  title: string
  heading?: boolean
  color: string
}) {
  const size = heading ? 24 : 17
  const [height, setHeight] = useState(heading ? 32 : 23)
  if (MaterialLabel) {
    return (
      <MaterialLabel
        text={title}
        selectable={false}
        size={size}
        fontFamily={heading ? 'sans-serif-medium' : undefined}
        style={{ height }}
        onIntrinsicSize={({ nativeEvent }) => setHeight(nativeEvent.height)}
      />
    )
  }
  return (
    <Text style={{ color, fontSize: size, fontWeight: heading ? '600' : undefined }}>
      {title}
    </Text>
  )
}

function SheetCase({ name }: Props) {
  const review = useContext(ReviewContext)
  const colors = useDocumentColors()
  const { height } = useSafeAreaFrame()
  const { top, bottom } = useSafeAreaInsets()
  const fit = name === 'SheetFit'
  let stops = [100, 50]
  if (Platform.OS === 'android') {
    if (name === 'SheetMedium') {
      // Material maps the middle of three stops to STATE_HALF_EXPANDED.
      // With two stops, the lower one is a collapsed peek instead.
      stops = [100, 50, 25]
    } else if (height > 0) {
      // The large example expands below the status bar. Screens truncates
      // detents against the dialog decor, so use physical pixels for insets.
      const pixels = PixelRatio.getPixelSizeForLayoutSize
      const frame = pixels(height)
      stops = [
        (100 * pixels(height - top)) / frame,
        (50 * pixels(height - bottom)) / frame,
      ]
    }
  }
  return (
    <>
      <Library name={name} />
      <Sheet
        native
        modal
        showsGrabber
        defaultOpen
        aria-label="Reading list"
        snapPointsMode={fit ? 'fit' : 'percent'}
        snapPoints={fit ? ['fit'] : stops}
        defaultPosition={name === 'SheetMedium' ? 1 : 0}
      >
        <Sheet.Overlay />
        <Sheet.Handle />
        <Sheet.Container>
          <Sheet.Background />
          <ReadingList testID={`sheet-content-${name}`}>
            {review ? undefined : (
              <>
                <ReadingListLabel heading title="Reading list" color={colors.text} />
                {readingTitles.map((title) => (
                  <ReadingListLabel key={title} title={title} color={colors.text} />
                ))}
              </>
            )}
          </ReadingList>
        </Sheet.Container>
      </Sheet>
    </>
  )
}

export function ReviewNavigation({ name }: { name: 'NavigationTabs' | 'SheetMedium' }) {
  return (
    <ReviewContext.Provider value>
      <NavigationCases name={name} />
    </ReviewContext.Provider>
  )
}

export function NavigationCases({ name }: Props) {
  // UIKit samples the scroll edge and the glass back button as the controller
  // joins its window. Mount these bars after the root's first layout.
  const waitForLayout =
    name === 'NavigationToolbar' ||
    name === 'NavigationTabs' ||
    name === 'NavigationAccessoryButton' ||
    (name === 'NavigationBar' && isSystemGlassPlatform())
  const [ready, setReady] = useState(Platform.OS !== 'ios' || !waitForLayout)
  useEffect(() => {
    if (ready) return
    const frame = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(frame)
  }, [ready])
  if (!ready) return null
  if (name.startsWith('Sheet')) return <SheetCase name={name} />
  if (name === 'NavigationHeaderCircle') {
    return (
      <View
        testID={`nav-content-${name}`}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
      >
        <NavigationHeaderCircle
          diameter={54}
          pointSize={24}
          tint="#2666ba"
          foregroundColor="#ffffff"
          action={{
            id: 'add',
            label: 'Add',
            systemImage: 'plus',
            icon: <Icon name="add" color="#ffffff" />,
            onPress: noop,
          }}
        />
      </View>
    )
  }
  return <RouterNavigation name={name} />
}
