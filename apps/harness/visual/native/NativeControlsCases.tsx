import { ComponentCard, ComponentLayout } from '../../src/usecases/NativeComponentsFit'
import { componentExamples } from '../../src/usecases/nativeComponentNames'
import { Glass, isSystemGlassPlatform } from '@thestralui/glass'
import {
  ActionPresentationProvider,
  ContextMenu,
  EditMenu,
  GlassButton,
  PopUpButton,
  PullDownButton,
  SelectableText,
  SystemFilterChip,
  useActionPresentation,
  type MenuItem,
} from '@thestralui/glass/action'
import {
  CardInteraction,
  Chart,
  CommandScope,
  Gauge,
  GaugeGroup,
  GlassBackdrop,
  LivePhoto,
  Map,
  PageIndicator,
  ReaderRevealGroup,
  SwipeActionRow,
  systemColorTokens,
  SystemServiceButton,
  SystemSymbol,
  WebView,
} from '@thestralui/glass/native'
import { useEffect, useState } from 'react'
import {
  AccessibilityInfo,
  DynamicColorIOS,
  Image,
  Linking,
  PixelRatio,
  Platform,
  processColor,
  Settings,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { useThemeName, YStack } from 'thestralui'
import { LinearGradient } from 'thestralui/linear-gradient'
import { AndroidCenter } from './AndroidCenter'
import { DialogPortals, SliderFlick, WiringCases } from './WiringCases'
import { wiringCases } from '../../../../tests/visual/native/wiringRoster'
import { ReviewCases, reviewRoute } from './ReviewCases.native'
import { NavigationCases } from './NavigationCases'
import { InputCases } from './InputCases'
import { FixtureArtwork, MaterialLabel } from './FixtureArtwork'
import {
  inputCases,
  nativeCases,
  navigationCases,
  popupWithStatusBar,
  type NativeCase,
} from '../../../../tests/visual/native/roster'

const noop = () => {}
const menu: MenuItem[] = [
  { id: 'inspect', title: 'View details', systemImage: 'info.circle', onPress: noop },
  { id: 'pinned', title: 'Pinned', state: 'on', onPress: noop },
  {
    id: 'archive',
    title: 'Archive',
    disabled: true,
    systemImage: 'archivebox',
    onPress: noop,
  },
  {
    id: 'delete',
    title: 'Delete',
    destructive: true,
    systemImage: 'trash',
    onPress: noop,
  },
]

function AndroidContextLabel({ backgroundColor }: { backgroundColor: string }) {
  const [intrinsic, setIntrinsic] = useState({ width: 240, height: 80 })
  if (!MaterialLabel) return null
  return (
    <View
      style={{
        width: 240,
        height: 80,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor,
      }}
    >
      {/* TextView centers glyphs horizontally, while Gravity floors the vertical inset. */}
      <AndroidCenter horizontal={false} vertical>
        <MaterialLabel
          text="Central Station"
          size={14}
          selectable={false}
          style={intrinsic}
          onIntrinsicSize={({ nativeEvent }) =>
            setIntrinsic({ width: nativeEvent.width, height: nativeEvent.height })
          }
        />
      </AndroidCenter>
    </View>
  )
}

function Presentation({ name }: { name: NativeCase }) {
  const { alert, actionSheet, share } = useActionPresentation()
  const cancel = { id: 'cancel', title: 'Cancel', role: 'cancel' } as const
  const show = () => {
    if (name === 'ShareSheet')
      void share({
        anchorID: 'present',
        title: 'Share itinerary',
        // The reference sets the controller title and shares a plain String.
        iosSubject: '',
        items: [{ type: 'text', value: 'Meet at Central Station at 9:30.' }],
      })
    else if (name === 'ActionSheet')
      void actionSheet({
        anchorID: 'present',
        title: 'Trip options',
        message: 'Weekend in Portland',
        actions: [
          { id: 'duplicate', title: 'Duplicate' },
          { id: 'remove', title: 'Delete trip', role: 'destructive' },
          cancel,
        ],
      })
    else if (name === 'AlertTextField')
      void alert({
        title: 'Rename trip',
        fields: [{ id: 'trip-title', label: 'Trip title', placeholder: 'Trip title' }],
        actions: [cancel, { id: 'save', title: 'Save' }],
      })
    else
      void alert({
        title: 'Save changes?',
        message: 'Update your weekend itinerary.',
        actions: [cancel, { id: 'save', title: 'Save' }],
      })
  }
  return (
    <AndroidCenter>
      <GlassButton
        height={Platform.OS === 'ios' ? 44 : 48}
        testID="present"
        title="Trip options"
        onPress={show}
      />
    </AndroidCenter>
  )
}

function Materials({ name }: { name: NativeCase }) {
  // UIKit samples the backdrop when the effect joins the window. Mounting both
  // layers in one transaction can leave glass tinted for the previous screen.
  const [laidOut, setLaidOut] = useState(false)
  const [ready, setReady] = useState(Platform.OS !== 'ios')
  useEffect(() => {
    if (!laidOut || ready) return
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setReady(true))
    })
    return () => cancelAnimationFrame(frame)
  }, [laidOut, ready])
  const dark = useThemeName().startsWith('dark')
  const android = Platform.OS === 'android'
  const caption = {
    fontSize: 14,
    // A pane can choose a light material over the clock in a dark window.
    // Let the caption follow its UIKit content view's effective appearance.
    color:
      Platform.OS === 'ios'
        ? DynamicColorIOS({ light: '#1447e6', dark: '#bedbff' })
        : systemColorTokens(dark ? 'dark' : 'light').systemLabel,
  }
  const backdrop = FixtureArtwork ? (
    <FixtureArtwork kind="clock" text="09:41" style={{ flex: 1 }} />
  ) : (
    <LinearGradient
      flex={1}
      colors={['blue-600', 'cyan-300', 'orange-400', 'red-500']}
      start={[0, 0]}
      end={[1, 1]}
      justify="flex-start"
      items="center"
    >
      <Text
        style={{
          marginTop: 20,
          fontSize: 32,
          color: systemColorTokens('light').systemLabel,
        }}
      >
        09:41
      </Text>
    </LinearGradient>
  )
  const label = (text: string) =>
    FixtureArtwork ? (
      <FixtureArtwork
        kind="caption"
        text={text}
        ink={caption.color}
        style={StyleSheet.absoluteFill}
      />
    ) : (
      <Text style={[caption, { fontWeight: '500', lineHeight: 20 }]}>{text}</Text>
    )
  const panel = (
    <Glass rounded={16} height={60} width={242} items="center" justify="center">
      {label(android ? 'Central Station' : 'Regular glass')}
    </Glass>
  )
  const layer = ready && (
    <View testID="material-ready" style={[StyleSheet.absoluteFill, styles.center]}>
      {name === 'GlassButton' ? (
        <>
          <GlassButton
            title="Add a stop"
            systemImage="plus"
            onPress={noop}
            width={192}
            height={52}
            items="center"
            justify="center"
          />
          <GlassButton
            title="Start trip"
            systemImage="arrow.right"
            prominent
            tint="blue-600"
            onPress={noop}
            width={192}
            height={52}
            items="center"
            justify="center"
          />
          <GlassButton
            title="Save for later"
            filled
            onPress={noop}
            width={192}
            height={52}
            items="center"
            justify="center"
          />
        </>
      ) : name === 'GlassGroup' ? (
        <Glass.Group
          flexDirection="row"
          gap={8}
          spacing={20}
          items="center"
          justify="center"
          width="100%"
          height={150}
        >
          {/* UIKit blends adjacent panes in depth order. Keep the leading
              pane in front without changing the layout or reading order. */}
          {['Walk', 'Transit', 'Cycle'].map((label, index, options) => (
            <Glass
              key={label}
              zIndex={isSystemGlassPlatform() ? options.length - index : undefined}
              rounded={16}
              height={52}
              px={FixtureArtwork ? 0 : 16}
              justify="center"
            >
              {FixtureArtwork ? (
                <FixtureArtwork kind="option" text={label} ink={caption.color} />
              ) : (
                <Text style={caption}>{label}</Text>
              )}
            </Glass>
          ))}
        </Glass.Group>
      ) : name === 'GlassBackdrop' ? (
        panel
      ) : (
        <>
          {panel}
          <Glass
            glassStyle="clear"
            rounded={16}
            height={60}
            width={242}
            items="center"
            justify="center"
          >
            {label(android ? 'Ferry Building' : 'Clear glass')}
          </Glass>
        </>
      )}
    </View>
  )
  return (
    <View
      onLayout={() => setLaidOut(true)}
      style={{
        width: '100%',
        height: 354,
        ...(!FixtureArtwork && { borderRadius: 24, overflow: 'hidden' as const }),
      }}
    >
      {name === 'GlassBackdrop' || Platform.OS === 'android' ? (
        <GlassBackdrop content={backdrop}>{layer}</GlassBackdrop>
      ) : (
        <>
          {backdrop}
          {layer}
        </>
      )}
    </View>
  )
}

function Control({ name }: { name: NativeCase }) {
  const dark = useThemeName().startsWith('dark')
  const android = Platform.OS === 'android'
  const ink = android ? (dark ? '#cac4d0' : '#49454f') : dark ? '#bedbff' : '#1447e6'
  const panelColor = android
    ? dark
      ? '#211f26'
      : '#f3edf7'
    : dark
      ? '#193cb8'
      : '#eff6ff'
  const gaugeTint = android ? undefined : ink
  if (inputCases.some((key) => key === name)) return <InputCases name={name} />
  switch (name) {
    case 'Glass':
    case 'GlassBackdrop':
    case 'GlassGroup':
    case 'GlassButton':
      return <Materials name={name} />
    case 'SystemFilterChip':
      return (
        <AndroidCenter>
          <View style={{ alignItems: 'center', gap: android ? 18 : 30 }}>
            <SystemFilterChip title="All trips" disclosure onPress={noop} />
            <SystemFilterChip title="Favorites" systemImage="star.fill" onPress={noop} />
          </View>
        </AndroidCenter>
      )
    case 'PullDownButton':
      return (
        <AndroidCenter>
          <PullDownButton
            height={android ? undefined : 44}
            testID="trigger"
            title="Trip options"
            items={menu}
          />
        </AndroidCenter>
      )
    case 'PopUpButton':
      return (
        <AndroidCenter>
          <PopUpButton
            height={android ? undefined : 44}
            testID="trigger"
            value="train"
            onValueChange={noop}
            options={[
              { title: 'Walking', value: 'walk', systemImage: 'figure.walk' },
              { title: 'Transit', value: 'train', systemImage: 'tram' },
              { title: 'Cycling', value: 'bike', systemImage: 'bicycle' },
            ]}
          />
        </AndroidCenter>
      )
    case 'ContextMenu':
    case 'EditMenu': {
      const Trigger = name === 'ContextMenu' ? ContextMenu : EditMenu
      return (
        <Trigger
          testID="trigger"
          items={menu}
          {...(name === 'EditMenu' ? { selectedText: 'Central Station' } : {})}
          // The native station label owns its 12 pt corners. A second clip on
          // the interaction host changes the edge when UIKit lifts the label.
          style={{ width: 240, height: 80 }}
        >
          {MaterialLabel && name === 'ContextMenu' ? (
            <AndroidContextLabel backgroundColor={panelColor} />
          ) : MaterialLabel ? (
            <MaterialLabel
              text="Central Station"
              align="center"
              selectable
              size={14}
              style={{ width: 240, height: 80, backgroundColor: panelColor }}
            />
          ) : FixtureArtwork ? (
            <FixtureArtwork
              kind="station"
              text="Central Station"
              ink={ink}
              bookColor={panelColor}
              style={{ width: 240, height: 80 }}
            />
          ) : (
            <View
              style={{
                width: 240,
                height: 80,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: panelColor,
                borderRadius: android ? 0 : 12,
              }}
            >
              <Text style={{ fontSize: 14, color: ink }}>Central Station</Text>
            </View>
          )}
        </Trigger>
      )
    }
    case 'SelectableText':
      return (
        <AndroidCenter vertical>
          <View testID="selectable">
            <SelectableText
              fontSize={22}
              style={{
                textAlign: 'center',
                ...(android
                  ? {}
                  : {
                      color: ink,
                      width: 208,
                      height: 44,
                      paddingTop: 8,
                      paddingBottom: 8,
                    }),
              }}
            >
              Central Station
            </SelectableText>
          </View>
        </AndroidCenter>
      )
    case 'Alert':
    case 'AlertTextField':
    case 'ActionSheet':
    case 'ShareSheet':
      return (
        <ActionPresentationProvider>
          <Presentation name={name} />
        </ActionPresentationProvider>
      )
    case 'PageIndicator': {
      const pixel = 1 / PixelRatio.get()
      const control = (compact: boolean) => (
        <PageIndicator
          key={String(compact)}
          count={7}
          page={2}
          compact={compact}
          style={android ? undefined : { width: compact ? 88 : 110, height: 44 }}
          accessibilityLabel="Trip pages"
          onPageChange={noop}
        />
      )
      if (!android) return <>{[false, true].map(control)}</>
      // Match LinearLayout's integer division for the second strip. Its
      // 48dp hit target includes one protective pixel at fractional densities.
      const compactInset = Math.floor(
        (PixelRatio.getPixelSizeForLayoutSize(280) -
          PixelRatio.getPixelSizeForLayoutSize(224)) /
          2
      )
      const extra = Number.isInteger(PixelRatio.get()) ? 0 : pixel
      return (
        <AndroidCenter>
          <View
            style={{
              alignItems: 'flex-start',
              gap: PixelRatio.roundToNearestPixel(18) - extra,
            }}
          >
            {control(false)}
            <View style={{ marginStart: compactInset * pixel }}>{control(true)}</View>
          </View>
        </AndroidCenter>
      )
    }
    case 'Gauge':
      if (!android) {
        return (
          <View style={{ width: 300 }}>
            <GaugeGroup
              tint={gaugeTint}
              spacing={20}
              minHeight={230}
              readings={[
                { label: 'Distance', value: 55 },
                { label: 'Capacity', value: 75, variant: 'capacity' },
                { label: 'Progress', value: 60, variant: 'circular' },
              ]}
            />
          </View>
        )
      }
      return (
        <ReaderRevealGroup>
          <YStack gap="5" width={300} style={{ gap: PixelRatio.roundToNearestPixel(20) }}>
            <Gauge tint={gaugeTint} label="Distance" value={55} />
            <Gauge tint={gaugeTint} label="Capacity" value={75} variant="capacity" />
            <Gauge tint={gaugeTint} label="Progress" value={60} variant="circular" />
          </YStack>
        </ReaderRevealGroup>
      )
    case 'Chart':
      return (
        <>
          {(['bar', 'line'] as const).map((mark) => (
            <Chart
              key={mark}
              mark={mark}
              label="Daily distance"
              xAxisLabel="Day"
              yAxisLabel="Miles"
              domain={[0, 9]}
              yAxisPosition="leading"
              height={210}
              data={[
                { label: 'Mon', value: 3 },
                { label: 'Tue', value: 7 },
                { label: 'Wed', value: 5 },
                { label: 'Thu', value: 9 },
                { label: 'Fri', value: 4 },
              ]}
            />
          ))}
        </>
      )
    case 'WebView':
      return (
        <View style={{ width: '100%' }}>
          <WebView
            title="Travel guide"
            height={250}
            source={{
              html: android
                ? `<meta name="viewport" content="width=device-width"><meta name="color-scheme" content="${dark ? 'dark' : 'light'}"><style>:root{color-scheme:${dark ? 'dark' : 'light'}}body{font:18px system-ui;padding:14px}</style><h2>Central Station</h2><p>The east entrance has step-free access to all platforms.</p>`
                : `<meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light dark"><style>body{font:18px system-ui;padding:14px;color:${dark ? '#fafafa' : '#161616'}}</style><h2>Central Station</h2><p>The east entrance has step-free access to all platforms.</p>`,
            }}
          />
        </View>
      )
    case 'SystemSymbol':
      return (
        <View style={{ flexDirection: 'row', gap: 24 }}>
          {['star.fill', 'heart.fill', 'plus.circle.fill'].map((symbol) => (
            <SystemSymbol
              key={symbol}
              name={symbol}
              size={android ? PixelRatio.roundToNearestPixel(42) : 42}
              color={android ? undefined : '#367be3'}
            />
          ))}
        </View>
      )
    case 'SwipeActionRow': {
      const palette = android ? systemColorTokens(dark ? 'dark' : 'light') : undefined
      const rowSize = { width: 300, height: android ? 56 : 76 }
      const row = (
        <View
          style={{
            ...rowSize,
            justifyContent: 'center',
            paddingHorizontal: FixtureArtwork ? 0 : 16,
            backgroundColor: palette?.systemSecondarySurface ?? panelColor,
          }}
        >
          {MaterialLabel ? (
            <MaterialLabel
              size={16}
              ink={processColor(palette?.systemLabel)}
              selectable={false}
              text="Central Station"
              style={{ flex: 1 }}
            />
          ) : FixtureArtwork ? (
            <FixtureArtwork
              kind="swipe"
              text="Central Station"
              ink={ink}
              style={{ flex: 1 }}
            />
          ) : (
            <Text style={{ fontSize: 14, color: ink }}>Central Station</Text>
          )}
        </View>
      )
      return (
        <View testID="swipe" style={rowSize}>
          <CommandScope
            commands={[{ id: 'delete', key: 'd', title: 'Delete', onPress: noop }]}
          >
            <CardInteraction value="station">
              <SwipeActionRow
                label="Central Station"
                onOpen={noop}
                action={{
                  title: 'Delete',
                  destructive: true,
                  systemImage: 'trash',
                  onPress: noop,
                }}
                fallback={() => row}
              >
                {row}
              </SwipeActionRow>
            </CardInteraction>
          </CommandScope>
        </View>
      )
    }
    case 'SystemServiceButton':
      return (
        <YStack width={286} gap="4">
          {(['appleSignIn', 'appleWallet', 'applePay'] as const).map((kind) => (
            <SystemServiceButton
              key={kind}
              kind={kind}
              onPress={noop}
              style={{ height: android ? 48 : 46 }}
            />
          ))}
        </YStack>
      )
    case 'Map':
      return (
        <Map
          label="Ferry terminal"
          showsPointsOfInterest={false}
          center={{ latitude: 37.7955, longitude: -122.3937 }}
          zoom={15}
          markers={[
            {
              id: 'ferry',
              title: 'Ferry Building',
              latitude: 37.7955,
              longitude: -122.3937,
            },
          ]}
        />
      )
    case 'LivePhoto':
      return <Landscape />
    default:
      throw Error('No fixture for ' + name)
  }
}
function Landscape() {
  const [ready, setReady] = useState(Platform.OS !== 'ios')
  const still = require('./live-landscape.jpg')
  return (
    <View
      style={{ width: '100%', height: 260 }}
      testID={ready ? 'photo-ready' : 'photo-loading'}
    >
      <LivePhoto
        label="Morning light"
        source={
          Platform.OS === 'ios'
            ? {
                imageURI: Image.resolveAssetSource(still)!.uri,
                videoURI: Image.resolveAssetSource(require('./live-landscape.mov'))!.uri,
              }
            : { imageURI: 'asset:/live-landscape.jpg', videoURI: '' }
        }
        onLoad={setReady}
        poster={
          Platform.OS === 'android' ? (
            <Image
              source={{ uri: 'asset:/live-landscape.jpg' }}
              style={{ width: '100%', height: 260 }}
              resizeMode="contain"
            />
          ) : undefined
        }
      />
    </View>
  )
}
const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', gap: 18 },
  screen: { flex: 1, paddingHorizontal: 24 },
})

const componentRoutes = [...componentExamples, 'Layout'] as const
const captureCases = [
  ...nativeCases,
  ...wiringCases,
  'DialogPortals',
  'SliderFlick',
] as const

export function NativeControlsCases() {
  const initial = Platform.OS === 'ios' && Settings.get('visualCase')
  const [component, setComponent] = useState(() =>
    componentRoutes.find((row) => row === initial)
  )
  const [review, setReview] = useState(() => reviewRoute(initial))
  const explicitStatusBar = initial === popupWithStatusBar
  const [name, setName] = useState<(typeof captureCases)[number] | undefined>(() => {
    if (explicitStatusBar) return 'PopUpButton'
    return captureCases.find((row) => row === initial)
  })
  const [motion, setMotion] = useState(false)
  const scheme = useThemeName().split('_')[0]
  const config =
    Platform.OS === 'android'
      ? 'android'
      : isSystemGlassPlatform()
        ? 'ios-glass'
        : 'ios-compat'
  useEffect(() => {
    const sub = Linking.addEventListener('url', ({ url }) => {
      const key = /^thestralui-test-app:\/\/controls\/(\w+)$/.exec(url)?.[1]
      setReview(reviewRoute(key))
      setComponent(componentRoutes.find((row) => row === key))
      setName(captureCases.find((row) => row === key))
    })
    void AccessibilityInfo.isReduceMotionEnabled().then(setMotion)
    return () => sub.remove()
  }, [])
  if (review) {
    return (
      <>
        {Platform.OS === 'android' && (
          <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
        )}
        <ReviewCases key={review} name={review} />
      </>
    )
  }
  if (component) {
    return (
      <View
        testID={`component-${component}-${scheme}`}
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor:
            scheme === 'dark' ? (Platform.OS === 'ios' ? '#1c1b1e' : '#000') : '#fff',
        }}
      >
        {Platform.OS === 'android' && (
          <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
        )}
        <AndroidCenter vertical key={component}>
          {component === 'Layout' ? (
            <ComponentLayout />
          ) : (
            <ComponentCard name={component} Center={AndroidCenter} />
          )}
        </AndroidCenter>
      </View>
    )
  }
  const control = nativeCases.find((key) => key === name)
  const wiring = wiringCases.find((key) => key === name)
  const navigation = navigationCases.find((key) => key === name)
  return (
    <YStack
      flex={1}
      style={{
        backgroundColor:
          Platform.OS === 'android'
            ? scheme === 'dark'
              ? '#141218'
              : '#fef7ff'
            : scheme === 'dark'
              ? '#1c1b1e'
              : '#faf9fb',
      }}
      testID={`native-visual-${config}-${scheme}-${motion ? 'reduced' : 'motion'}-${PixelRatio.getFontScale()}`}
    >
      {/* The UIKit reference inherits its status bar style. Forcing the same
          icon color explicitly can still change how iOS composites glass. */}
      {Platform.OS === 'android' && (
        <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
      )}
      {explicitStatusBar && <StatusBar barStyle="light-content" />}
      {name && (
        <View
          key={name}
          onLayout={
            Platform.OS === 'android'
              ? () => console.info('native-visual-mounted-' + name)
              : undefined
          }
          testID={`native-visual-${explicitStatusBar ? popupWithStatusBar : name}`}
          style={{ flex: 1 }}
        >
          {navigation ? (
            <NavigationCases name={navigation} />
          ) : (
            <View style={[styles.screen, styles.center]}>
              {name === 'DialogPortals' && <DialogPortals />}
              {name === 'SliderFlick' && <SliderFlick />}
              {wiring && <WiringCases name={wiring} />}
              {control && <Control name={control} />}
            </View>
          )}
        </View>
      )}
    </YStack>
  )
}
