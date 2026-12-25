import { isSystemGlassPlatform } from '@thestralui/glass'
import { SelectableText } from '@thestralui/glass/action'
import { useNativeNavigationTheme } from '@thestralui/native-nav-theme'
import {
  NavigationBar,
  NavigationHeaderCircle,
  NavigationSearchField,
  NavigationStack,
  NavigationStackProvider,
  NavigationToolbar,
  type NavigationStackHosts,
} from '@thestralui/native-nav-theme/stack'
import {
  NavigationAccessoryButton,
  NavigationScrollContent,
  NavigationTabs,
  type NavigationTab,
  type TabRouter,
} from '@thestralui/native-nav-theme/tabs'
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
} from 'react'
import {
  PixelRatio,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native'
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context'
import { Path, Svg } from 'react-native-svg'
import {
  Label,
  ScrollView as LibraryScrollView,
  Sheet,
  Square,
  Text as LibraryText,
} from 'thestralui'
import { FastList } from '@thestralui/fast-list'

import {
  FixtureArtwork,
  FixtureScrollBackground,
  MaterialBookRow,
  MaterialLabel,
} from './FixtureArtwork'
import type { navigationCases } from './roster'

type Case = (typeof navigationCases)[number]
type Props = { name: Case }
type Review =
  | 'ReviewScrollView'
  | 'ReviewFastList'
  | 'ReviewShapes'
  | 'ReviewLabel'
  | 'ReviewText'
const ReviewContext = createContext<Review | undefined>(undefined)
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

// These are the book covers and text of the sample document, independent
// of the system colors and typography used by the surrounding controls.
function useDocumentColors() {
  const dark = useColorScheme() === 'dark'
  if (Platform.OS === 'android')
    return {
      background: dark ? '#141218' : '#fef7ff',
      text: dark ? '#cac4d0' : '#49454f',
      border: dark ? '#49454f' : '#cac4d0',
      books: dark
        ? ['#d0bcff', '#efb8c8', '#ccc2dc', '#4f378b']
        : ['#6750a4', '#7d5260', '#625b71', '#eaddff'],
    }
  return {
    background: dark ? '#1c398e' : '#dbeafe',
    text: dark ? '#bedbff' : '#1447e6',
    border: dark ? '#1447e6' : '#8ec5ff',
    books: ['#5381cc', '#e18a55', '#729e8c', '#9889c8'],
  }
}

// Android's ViewGroup measures each child and each inset separately in pixels.
const dp = (value: number) => PixelRatio.roundToNearestPixel(value)

const books = [
  'Design',
  'Travel',
  'Architecture',
  'History',
  'Photography',
  'Music',
  'Art',
  'Fiction',
  'Science',
  'Poetry',
  'Nature',
  'Technology',
]

function Library({ name }: Props) {
  const colors = useDocumentColors()
  const review = useContext(ReviewContext)
  const Scroller = review === 'ReviewScrollView' ? LibraryScrollView : ScrollView
  const bookHeight = Platform.OS === 'ios' ? 75 : 2 * dp(16) + dp(42) + dp(1)
  function book(title: string, index: number) {
    if (review === 'ReviewShapes') {
      return (
        <View
          key={title}
          style={{
            height: bookHeight,
            paddingBottom: dp(1),
            flexDirection: 'row',
            alignItems: 'center',
            gap: dp(18),
          }}
        >
          <Square
            width={dp(32)}
            height={dp(42)}
            rounded={dp(5)}
            borderCurve={Platform.OS === 'ios' ? 'continuous' : undefined}
            style={{ backgroundColor: colors.books[index % colors.books.length] }}
          />
          {FixtureArtwork ? (
            <FixtureArtwork
              kind="bookTitle"
              text={title}
              ink={colors.text}
              style={StyleSheet.absoluteFill}
            />
          ) : MaterialLabel ? (
            <MaterialLabel
              text={title}
              selectable={false}
              size={17}
              style={{ flex: 1, height: dp(23.2), top: -StyleSheet.hairlineWidth }}
            />
          ) : (
            <Text style={{ fontSize: 17, color: colors.text }}>{title}</Text>
          )}
          <View
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: dp(1),
              backgroundColor: colors.border,
            }}
          />
        </View>
      )
    }
    return FixtureArtwork ? (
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
  }
  if (review === 'ReviewFastList') {
    return (
      <NavigationScrollContent>
        <FastList
          data={books}
          contentInsetAdjustmentBehavior="automatic"
          getFixedItemSize={() => bookHeight}
          estimatedItemSize={bookHeight}
          ItemSeparatorComponent={null}
          showsVerticalScrollIndicator={false}
          style={{ flex: 1, backgroundColor: colors.background }}
          ListHeaderComponent={<View style={{ height: 24 }} />}
          renderItem={({ item, index }) => (
            <View style={{ paddingHorizontal: 24 }}>{book(item, index)}</View>
          )}
        />
      </NavigationScrollContent>
    )
  }
  return (
    <NavigationScrollContent>
      <Scroller
        style={{
          flex: 1,
          backgroundColor:
            FixtureScrollBackground ||
            (Platform.OS === 'android' && name === 'NavigationSearchField')
              ? 'transparent'
              : colors.background,
        }}
        contentContainerStyle={{ padding: 24 }}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        testID={`nav-content-${name}`}
      >
        {FixtureScrollBackground && (
          <FixtureScrollBackground
            color={colors.background}
            style={{ position: 'absolute' }}
          />
        )}
        {books.map(book)}
      </Scroller>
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
    const hosts: NavigationStackHosts = {
      Stack,
      ThemeProvider,
      useIsFocused,
      useIsFirstRoute: () => !detail,
    }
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
      const router = { Tabs, NativeTabs }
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
  return <ExpoRoot location="/" context={context} />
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
  const review = useContext(ReviewContext)
  if (review === 'ReviewLabel' || review === 'ReviewText') {
    const Line = review === 'ReviewLabel' ? Label : LibraryText
    // Android's React Native text spans round sp up to whole pixels. Keep the
    // Material text view's fractional size and theme tracking for this sheet.
    const materialLine = MaterialLabel ? (
      <SelectableText userSelect="none">{title}</SelectableText>
    ) : undefined
    return (
      <Line
        render={materialLine}
        minHeight={0}
        width="100%"
        fontSize={size}
        lineHeight={Platform.OS === 'ios' ? (heading ? '28.6667px' : '20px') : undefined}
        style={{
          color,
          ...(MaterialLabel
            ? { fontFamily: heading ? 'sans-serif-medium' : 'sans-serif' }
            : { fontFamily: 'System', fontWeight: heading ? '600' : '400' }),
        }}
      >
        {title}
      </Line>
    )
  }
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
  const colors = useDocumentColors()
  const { height } = useSafeAreaFrame()
  const { top, bottom } = useSafeAreaInsets()
  const fit = name === 'SheetFit'
  // Screens measures detents against the edge-to-edge dialog. The reference
  // expands below the status bar and halves the area above the navigation bar.
  // Calculate in physical pixels since Screens truncates its final height.
  const pixels = PixelRatio.getPixelSizeForLayoutSize
  const frame = pixels(height)
  const stops =
    Platform.OS === 'android' && frame > 0
      ? [(100 * pixels(height - top)) / frame, (50 * pixels(height - bottom)) / frame]
      : [100, 50]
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
          <View
            style={
              Platform.OS === 'android'
                ? { padding: dp(28), gap: dp(20) }
                : { padding: 28, paddingTop: 46, gap: 20 }
            }
            testID={`sheet-content-${name}`}
          >
            <ReadingListLabel heading title="Reading list" color={colors.text} />
            {['The design of books', 'A field guide to maps', 'The art of letters'].map(
              (title) => (
                <ReadingListLabel key={title} title={title} color={colors.text} />
              )
            )}
          </View>
        </Sheet.Container>
      </Sheet>
    </>
  )
}

export function NavigationCases({ name, review }: Props & { review?: Review }) {
  return (
    <ReviewContext.Provider value={review}>
      <NavigationScreen name={name} />
    </ReviewContext.Provider>
  )
}

function NavigationScreen({ name }: Props) {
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
