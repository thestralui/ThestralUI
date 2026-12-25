import { Alert } from '@thestralui/alert'
import { Badge } from '@thestralui/badge'
import { Breadcrumbs } from '@thestralui/breadcrumbs'
import { Chip } from '@thestralui/chip'
import { Empty } from '@thestralui/empty'
import { Kbd } from '@thestralui/kbd'
import { Backpack, Check } from '@thestralui/local-icons'
import { useState } from 'react'
import {
  DynamicColorIOS,
  PixelRatio,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  AlertDialog,
  Anchor,
  Avatar,
  Button,
  Checkbox,
  Dialog,
  Field,
  Glass,
  GlassButton,
  Group,
  Image,
  Input,
  Menu,
  Popover,
  RadioGroup,
  Surface,
  Switch,
  Text as LabelText,
  XStack,
  YStack,
  useThemeName,
} from 'thestralui'
import { LinearGradient } from 'thestralui/linear-gradient'
import { AspectRatioFixture } from '../../src/families/AspectRatioFixture'
import { SkeletonFixture } from '../../src/families/SkeletonFixture'
import { AndroidCenter } from './AndroidCenter'
import { FixtureArtwork, useClockBackdrop } from './FixtureArtwork'
import { InputCases } from './InputCases'
import { NavigationCases } from './NavigationCases'

const ios = Platform.OS === 'ios'
const noop = () => {}
// These routes deliberately leave the regression and interaction cases alone.
const reviewNames = [
  'ReviewAlert',
  'ReviewAlertDialog',
  'ReviewAnchor',
  'ReviewAspectRatio',
  'ReviewAvatar',
  'ReviewBadge',
  'ReviewBreadcrumbs',
  'ReviewCheckbox',
  'ReviewChip',
  'ReviewCreateMenu',
  'ReviewDialog',
  'ReviewEmpty',
  'ReviewFastList',
  'ReviewFieldLabel',
  'ReviewGlass',
  'ReviewGroup',
  'ReviewImage',
  'ReviewKbd',
  'ReviewLabel',
  'ReviewLinearGradient',
  'ReviewMenu',
  'ReviewPopover',
  'ReviewRadioGroup',
  'ReviewScrollView',
  'ReviewShapes',
  'ReviewSkeleton',
  'ReviewSurface',
  'ReviewSwitch',
  'ReviewText',
] as const

export function reviewRoute(key: unknown) {
  return reviewNames.find((name) => name === key)
}
type ReviewName = (typeof reviewNames)[number]

function TripMenu() {
  return (
    <AndroidCenter>
      <Menu native>
        <Menu.Trigger asChild>
          <GlassButton title="Trip options" height={ios ? 44 : undefined} />
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item key="inspect" textValue="View details" onSelect={noop}>
            <Menu.ItemTitle>View details</Menu.ItemTitle>
            <Menu.ItemIcon ios={{ name: 'info.circle' }} />
          </Menu.Item>
          <Menu.CheckboxItem key="pinned" checked textValue="Pinned">
            <Menu.ItemTitle>Pinned</Menu.ItemTitle>
          </Menu.CheckboxItem>
          <Menu.Item key="archive" disabled textValue="Archive">
            <Menu.ItemTitle>Archive</Menu.ItemTitle>
            <Menu.ItemIcon ios={{ name: 'archivebox' }} />
          </Menu.Item>
          <Menu.Item key="delete" destructive textValue="Delete" onSelect={noop}>
            <Menu.ItemTitle>Delete</Menu.ItemTitle>
            <Menu.ItemIcon ios={{ name: 'trash' }} />
          </Menu.Item>
        </Menu.Content>
      </Menu>
    </AndroidCenter>
  )
}

// Consume the title as a UILabel string. Raw React Native text must never
// mount as a child of an Expo view.
function PaneTitle({ children, ...props }: React.ComponentProps<typeof View>) {
  return FixtureArtwork ? (
    <FixtureArtwork {...props} kind="paneTitle" text={String(children)} />
  ) : null
}

function Details({ name }: { name: ReviewName }) {
  const { height } = useWindowDimensions()
  const { top, bottom } = useSafeAreaInsets()
  const dark = useThemeName().startsWith('dark')
  // UIKit centers its odd-pixel label on the pane's center line. Yoga
  // rounds the origin to a whole pixel before positioning the text.
  const centeredTitle = ios
    ? { transform: [{ translateY: StyleSheet.hairlineWidth / 2 }] }
    : undefined
  // The presentation samples this button through its translucent background.
  // Let UIKit center the intrinsic face inside the larger touch target.
  const trigger = ios ? (
    <GlassButton
      buttonVariant="filled"
      title="Save"
      size="md"
      compactHeight={34}
      width="100%"
      height={44}
    />
  ) : (
    <Button native variant="filled" width="100%" height={48}>
      Save
    </Button>
  )
  const body = (
    <View style={{ height: 160, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={[{ fontSize: 17, color: dark ? '#fff' : '#000' }, centeredTitle]}>
        Details
      </Text>
    </View>
  )
  if (name === 'ReviewDialog') {
    return (
      <Dialog native defaultOpen>
        <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Content height="50%" aria-label="Details">
            <View style={{ height: 160, alignItems: 'center', justifyContent: 'center' }}>
              {/* UILabel participates in the sheet's automatic text vibrancy. */}
              <Dialog.Title
                render={ios ? <PaneTitle /> : undefined}
                {...(ios && { width: '100%', height: '100%' })}
              >
                Details
              </Dialog.Title>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    )
  }
  if (name === 'ReviewPopover') {
    return (
      <Popover native defaultOpen>
        <Popover.Trigger asChild>{trigger}</Popover.Trigger>
        <Popover.Content
          height={ios ? height - top - bottom : undefined}
          aria-label="Details"
        >
          {ios ? (
            body
          ) : (
            <Text style={{ fontSize: 17, color: dark ? '#fff' : '#000' }}>Details</Text>
          )}
        </Popover.Content>
      </Popover>
    )
  }
  return (
    <AlertDialog native defaultOpen>
      <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Content>
          <AlertDialog.Title>Details</AlertDialog.Title>
          <AlertDialog.Description>Save</AlertDialog.Description>
          <AlertDialog.Cancel asChild>
            <Button>Cancel</Button>
          </AlertDialog.Cancel>
          <AlertDialog.Action asChild>
            <Button>OK</Button>
          </AlertDialog.Action>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog>
  )
}

function ClockGradient() {
  const { ready, onLayout } = useClockBackdrop()
  return (
    <LinearGradient
      width="100%"
      height={354}
      rounded={24}
      borderCurve={ios ? 'continuous' : undefined}
      items="center"
      justify="center"
      colors={['#155dfc', '#53eafd', '#ff8904', '#fb2c36']}
      start={[0, 0]}
      end={[1, 1]}
      onLayout={onLayout}
    >
      {FixtureArtwork ? (
        <FixtureArtwork kind="clockText" text="09:41" style={StyleSheet.absoluteFill} />
      ) : (
        <Text style={{ color: 'white', fontWeight: '700', fontSize: 76 }}>09:41</Text>
      )}
      {FixtureArtwork && ready && (
        <Glass position="absolute" rounded={16} width={242} height={60}>
          <FixtureArtwork
            kind="caption"
            text="Regular glass"
            ink={DynamicColorIOS({ light: '#1447e6', dark: '#bedbff' })}
            style={StyleSheet.absoluteFill}
          />
        </Glass>
      )}
    </LinearGradient>
  )
}

function Sample({ name }: { name: ReviewName }) {
  const dark = useThemeName().startsWith('dark')
  const [saved, setSaved] = useState(false)
  switch (name) {
    case 'ReviewMenu':
    case 'ReviewCreateMenu':
      // Menu is the public compound component built by createNativeMenu.
      return ios ? (
        <View style={{ alignItems: 'center' }}>
          <TripMenu />
        </View>
      ) : (
        <TripMenu />
      )
    case 'ReviewAlertDialog':
    case 'ReviewDialog':
    case 'ReviewPopover':
      return <Details name={name} />
    case 'ReviewChip':
      return (
        <AndroidCenter>
          <View style={{ alignItems: 'center', gap: ios ? 14 : 18 }}>
            <Chip native disclosure onPress={noop}>
              All trips
            </Chip>
            <Chip native systemImage="star.fill" onPress={noop}>
              Favorites
            </Chip>
          </View>
        </AndroidCenter>
      )
    case 'ReviewGroup':
      return (
        <Group width="100%">
          <InputCases name="SystemSegmentedControl" />
        </Group>
      )
    case 'ReviewSwitch':
      // UIKit floors the left inset of its 61pt alignment rectangle.
      // Give Yoga an even number of pixels to avoid a half-pixel origin.
      return (
        <Switch
          native
          defaultChecked
          aria-label="Enable reminders"
          nativeProps={{
            style: {
              alignSelf: 'center',
              width:
                61 -
                (PixelRatio.getPixelSizeForLayoutSize(61) % 2) * StyleSheet.hairlineWidth,
            },
          }}
        />
      )
    case 'ReviewRadioGroup':
      return (
        <RadioGroup
          native
          width="100%"
          gap={0}
          defaultValue="Afternoon"
          aria-label="Time of day"
        >
          {['Morning', 'Afternoon', 'Evening'].map((period) => (
            <RadioGroup.Item key={period} value={period} aria-label={period} />
          ))}
        </RadioGroup>
      )
    case 'ReviewCheckbox':
      return <Checkbox native defaultChecked aria-label="Save" />
    case 'ReviewGlass':
      return <Glass glassStyle="clear" width={160} height={64} />
    case 'ReviewSurface':
      return <Surface native filled elevated rounded width={160} height={64} />
    case 'ReviewImage':
      return ios ? (
        <Image
          src={require('./live-landscape.jpg')}
          alt="Morning light"
          width="100%"
          height={260}
          objectFit="contain"
        />
      ) : (
        <View style={{ flexDirection: 'row', gap: 24 }}>
          {['star', 'favorite', 'add_circle'].map((symbol) => (
            <Image
              key={symbol}
              src={'thestral_' + symbol}
              alt={symbol}
              tintColor={dark ? '#d0bcff' : '#6750a4'}
              width={PixelRatio.roundToNearestPixel(42)}
              height={PixelRatio.roundToNearestPixel(42)}
              objectFit="contain"
            />
          ))}
        </View>
      )
    case 'ReviewLinearGradient':
      return <ClockGradient />
    case 'ReviewFieldLabel':
      return (
        <Field name="trip" width="100%">
          <Field.Label>Trip title</Field.Label>
          <Input native placeholder="Trip title" aria-label="Trip title" />
        </Field>
      )
    case 'ReviewAnchor':
      return (
        <YStack items="flex-start">
          <Anchor href="https://example.org/routes">View walking routes</Anchor>
          <Anchor href="https://example.org/access">Accessibility information</Anchor>
        </YStack>
      )
    case 'ReviewAlert':
      return (
        <Alert
          variant="success"
          icon={<Check size={24} />}
          title="Changes saved"
          description="Your team can see the latest version."
        />
      )
    case 'ReviewAvatar':
      return (
        <XStack gap="3" items="center">
          {['AM', 'JS'].map((initials) => (
            <Avatar key={initials} size="16" circular>
              <Avatar.Fallback backgroundColor="color-4" items="center" justify="center">
                <LabelText color="color" fontSize={22} fontWeight="500">
                  {initials}
                </LabelText>
              </Avatar.Fallback>
            </Avatar>
          ))}
        </XStack>
      )
    case 'ReviewBadge':
      return <Badge count={3} alignSelf="center" />
    case 'ReviewBreadcrumbs':
      return (
        <Breadcrumbs
          accessibilityLabel="Guide location"
          maxItems={3}
          items={[
            { label: 'Library', href: '/library' },
            { label: 'Field guides', href: '/guides' },
            { label: 'Birds', href: '/birds' },
            { label: 'Wetlands' },
          ]}
        />
      )
    case 'ReviewEmpty':
      return saved ? (
        <LabelText>Cedar Loop</LabelText>
      ) : (
        <Empty size="lg">
          <Empty.Icon>
            <Backpack size={48} />
          </Empty.Icon>
          <Empty.Title>No saved trails</Empty.Title>
          <Empty.Description>
            Save a trail to find it here when you plan your next walk.
          </Empty.Description>
          <Empty.Actions>
            <Button native onPress={() => setSaved(true)}>
              Save Cedar Loop
            </Button>
          </Empty.Actions>
        </Empty>
      )
    case 'ReviewKbd':
      return (
        <YStack gap="4">
          <XStack items="center" justify="space-between" gap="5">
            <LabelText>Find in document</LabelText>
            <Kbd keys={['Mod', 'F']} />
          </XStack>
          <XStack items="center" justify="space-between" gap="5">
            <LabelText>Close</LabelText>
            <Kbd>Esc</Kbd>
          </XStack>
        </YStack>
      )
    case 'ReviewSkeleton':
      return <SkeletonFixture />
    case 'ReviewAspectRatio':
      return <AspectRatioFixture />
  }
}

export function ReviewCases({ name }: { name: ReviewName }) {
  const dark = useThemeName().startsWith('dark')
  if (name === 'ReviewLabel' || name === 'ReviewText') {
    return <NavigationCases name="SheetLarge" review={name} />
  }
  if (
    name === 'ReviewScrollView' ||
    name === 'ReviewFastList' ||
    name === 'ReviewShapes'
  ) {
    return (
      <NavigationCases
        name={name === 'ReviewShapes' ? 'NavigationBar' : 'NavigationLargeTitle'}
        review={name}
      />
    )
  }
  const full =
    name === 'ReviewAlertDialog' ||
    name === 'ReviewDialog' ||
    name === 'ReviewPopover' ||
    name === 'ReviewCheckbox'
  const card = name === 'ReviewGlass' || name === 'ReviewSurface'
  const background =
    full || card
      ? dark
        ? card && ios
          ? '#1c1b1e'
          : '#000'
        : '#fff'
      : ios
        ? dark
          ? '#1c1b1e'
          : '#faf9fb'
        : dark
          ? '#141218'
          : '#fef7ff'
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: background,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: full ? 0 : 24,
      }}
    >
      <Sample name={name} />
    </View>
  )
}
