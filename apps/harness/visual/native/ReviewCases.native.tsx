import * as renderList from '@thestralui/private-ui/legend-list'
import { Alert } from '@thestralui/private-ui/alert'
import { AspectRatio } from '@thestralui/private-ui/aspect-ratio'
import { Badge } from '@thestralui/private-ui/badge'
import { Breadcrumbs } from '@thestralui/private-ui/breadcrumbs'
import { Chip } from '@thestralui/private-ui/chip'
import { Empty } from '@thestralui/private-ui/empty'
import { FastList } from '@thestralui/private-ui/fast-list'
import { SystemSymbol } from 'thestralui/glass/native'
import { Kbd } from '@thestralui/private-ui/kbd'
import { Backpack, Check } from 'thestralui/icons'
import { Skeleton } from '@thestralui/private-ui/skeleton'
import { useState } from 'react'
import { Platform, PlatformColor, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  AlertDialog,
  Anchor,
  Avatar,
  Button,
  Card,
  Checkbox,
  Circle,
  Collapsible,
  ContextMenu,
  createNativeMenu,
  Dialog,
  Field,
  Glass,
  GlassButton,
  Group,
  Image,
  Input,
  Label,
  ListItem,
  Menu,
  Popover,
  RadioGroup,
  ScrollView,
  Spinner,
  Square,
  Surface,
  Switch,
  Text,
  XStack,
  YStack,
  useThemeName,
} from 'thestralui'
import { LinearGradient } from 'thestralui/linear-gradient'
import { ComponentCard } from '../../src/usecases/NativeComponentsFit'
import { WiringExample } from './WiringCases'
import { books } from './BookDocument'
import { Clock, GlassArtwork, GlassCaption, gradientColors } from './GlassArtwork'
import { ReviewNavigation } from './NavigationCases'

const ios = Platform.OS === 'ios'
const noop = () => {}
// These routes deliberately leave the regression and interaction cases alone.
const cardExamples = {
  ReviewAccordion: 'Accordion',
  ReviewInput: 'Input',
  ReviewListItem: 'ListItem',
  ReviewProgress: 'Progress',
  ReviewSeparator: 'Separator',
  ReviewTabs: 'Tabs',
  ReviewTooltip: 'Tooltip',
} as const
const wiringExamples = {
  ReviewSelect: 'NativeSelect',
  ReviewSlider: 'NativeSlider',
  ReviewToast: 'NativeToast',
  ReviewToggleGroup: 'NativeSegments',
} as const
const reviewNames = [
  ...(Object.keys(cardExamples) as (keyof typeof cardExamples)[]),
  ...(Object.keys(wiringExamples) as (keyof typeof wiringExamples)[]),
  'ReviewAlert',
  'ReviewAlertDialog',
  'ReviewAnchor',
  'ReviewAspectRatio',
  'ReviewAvatar',
  'ReviewBadge',
  'ReviewBreadcrumbs',
  'ReviewButton',
  'ReviewCard',
  'ReviewCheckbox',
  'ReviewChip',
  'ReviewCollapsible',
  'ReviewContextMenu',
  'ReviewCreateMenu',
  'ReviewDialog',
  'ReviewEmpty',
  'ReviewFastList',
  'ReviewField',
  'ReviewGlass',
  'ReviewGroup',
  'ReviewImage',
  'ReviewKbd',
  'ReviewLabel',
  'ReviewLinearGradient',
  'ReviewMenu',
  'ReviewNavigationTabs',
  'ReviewPopover',
  'ReviewRadioGroup',
  'ReviewScrollView',
  'ReviewShapes',
  'ReviewSheet',
  'ReviewSkeleton',
  'ReviewSpinner',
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
  )
}

const { Menu: FileMenu } = createNativeMenu('Menu')

function FileActions() {
  return (
    <FileMenu>
      <FileMenu.Trigger asChild>
        <GlassButton title="File actions" />
      </FileMenu.Trigger>
      <FileMenu.Content>
        <FileMenu.Item key="duplicate" textValue="Duplicate" onSelect={noop}>
          <FileMenu.ItemTitle>Duplicate</FileMenu.ItemTitle>
        </FileMenu.Item>
        <FileMenu.Item key="share" textValue="Share" onSelect={noop}>
          <FileMenu.ItemTitle>Share</FileMenu.ItemTitle>
        </FileMenu.Item>
      </FileMenu.Content>
    </FileMenu>
  )
}

function StationActions() {
  return (
    <ContextMenu native>
      <ContextMenu.Trigger asChild>
        <YStack width={240} height={80} items="center" justify="center">
          <Text>Central Station</Text>
        </YStack>
      </ContextMenu.Trigger>
      <ContextMenu.Content>
        <ContextMenu.Item key="inspect" textValue="View details" onSelect={noop}>
          <ContextMenu.ItemTitle>View details</ContextMenu.ItemTitle>
          <ContextMenu.ItemIcon ios={{ name: 'info.circle' }} />
        </ContextMenu.Item>
        {ios ? (
          <ContextMenu.CheckboxItem key="pinned" checked textValue="Pinned">
            <ContextMenu.ItemTitle>Pinned</ContextMenu.ItemTitle>
          </ContextMenu.CheckboxItem>
        ) : (
          <ContextMenu.Item key="pin" textValue="Pin" onSelect={noop}>
            <ContextMenu.ItemTitle>Pin</ContextMenu.ItemTitle>
          </ContextMenu.Item>
        )}
        <ContextMenu.Item key="archive" disabled textValue="Archive">
          <ContextMenu.ItemTitle>Archive</ContextMenu.ItemTitle>
          <ContextMenu.ItemIcon ios={{ name: 'archivebox' }} />
        </ContextMenu.Item>
        {ios ? (
          <ContextMenu.Item key="delete" destructive textValue="Delete" onSelect={noop}>
            <ContextMenu.ItemTitle>Delete</ContextMenu.ItemTitle>
            <ContextMenu.ItemIcon ios={{ name: 'trash' }} />
          </ContextMenu.Item>
        ) : (
          <ContextMenu.Item key="share" textValue="Share" onSelect={noop}>
            <ContextMenu.ItemTitle>Share</ContextMenu.ItemTitle>
          </ContextMenu.Item>
        )}
      </ContextMenu.Content>
    </ContextMenu>
  )
}

function Details({ name }: { name: ReviewName }) {
  const trigger = (
    <Button
      native
      variant="filled"
      width={name === 'ReviewPopover' && !ios ? undefined : '100%'}
    >
      Save
    </Button>
  )
  if (name === 'ReviewDialog') {
    return (
      <Dialog native defaultOpen>
        <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Content height="50%" aria-label="Details">
            <View style={{ height: 160, alignItems: 'center', justifyContent: 'center' }}>
              <Dialog.Title>Details</Dialog.Title>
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
        <Popover.Content aria-label="Details">
          {ios ? (
            <View style={{ height: 160, alignItems: 'center', justifyContent: 'center' }}>
              <Text>Details</Text>
            </View>
          ) : (
            <Text>Details</Text>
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

function GlassExample() {
  const panels = (
    <YStack gap={18}>
      {(['regular', 'clear'] as const).map((style) => {
        const title = style === 'regular' ? 'Regular glass' : 'Clear glass'
        return (
          <Glass
            key={style}
            glassStyle={style}
            rounded={16}
            width={242}
            height={60}
            items="center"
            justify="center"
          >
            {ios ? (
              <GlassCaption title={title} />
            ) : (
              <Text fontSize={14} fontWeight="600">
                {title}
              </Text>
            )}
          </Glass>
        )
      })}
    </YStack>
  )
  if (ios) {
    return (
      <View
        style={{
          width: '100%',
          height: 354,
          borderRadius: 24,
          borderCurve: 'continuous',
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <GlassArtwork />
        {panels}
      </View>
    )
  }
  return (
    <LinearGradient
      width="100%"
      height={354}
      rounded={24}
      items="center"
      justify="center"
      colors={gradientColors}
      start={[0, 0]}
      end={[1, 1]}
    >
      <Clock />
      {panels}
    </LinearGradient>
  )
}

function Sample({ name }: { name: ReviewName }) {
  const [saved, setSaved] = useState(false)
  if (name in cardExamples) {
    return <ComponentCard name={cardExamples[name as keyof typeof cardExamples]} />
  }
  if (name in wiringExamples) {
    return (
      <View
        style={{ width: 160, alignItems: name === 'ReviewSelect' ? 'center' : 'stretch' }}
      >
        <WiringExample name={wiringExamples[name as keyof typeof wiringExamples]} />
      </View>
    )
  }
  switch (name) {
    case 'ReviewButton':
      return (
        <Button native variant="filled" onPress={noop}>
          Continue
        </Button>
      )
    case 'ReviewSpinner':
      return <Spinner size="large" />
    case 'ReviewSwitch':
      return <Switch native defaultChecked aria-label="Alerts" />
    case 'ReviewMenu':
      return (
        <View>
          <TripMenu />
        </View>
      )
    case 'ReviewCreateMenu':
      return (
        <View>
          <FileActions />
        </View>
      )
    case 'ReviewContextMenu':
      return (
        <View>
          <StationActions />
        </View>
      )
    case 'ReviewCollapsible':
      return (
        <View style={{ width: 160 }}>
          <Collapsible native>
            <Collapsible.Trigger>
              <Text>Info</Text>
            </Collapsible.Trigger>
            <Collapsible.Content>
              <Text>More</Text>
            </Collapsible.Content>
          </Collapsible>
        </View>
      )
    case 'ReviewDialog':
      return ios ? <Details name={name} /> : <WiringExample name="NativeDialog" />
    case 'ReviewAlertDialog':
    case 'ReviewPopover':
      return <Details name={name} />
    case 'ReviewChip':
      return (
        <View style={{ alignItems: 'center', gap: ios ? 14 : 18 }}>
          <Chip native disclosure onPress={noop}>
            All trips
          </Chip>
          <Chip native systemImage="star.fill" onPress={noop}>
            Favorites
          </Chip>
        </View>
      )
    case 'ReviewGroup':
      return (
        <Group orientation="horizontal">
          {['Day', 'Week', 'Month'].map((period) => (
            <Group.Item key={period}>
              <Button native variant={ios ? undefined : 'outlined'} onPress={noop}>
                {period}
              </Button>
            </Group.Item>
          ))}
        </Group>
      )
    case 'ReviewRadioGroup':
      return (
        <RadioGroup
          native
          width={ios ? '100%' : undefined}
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
      if (!ios) return <ComponentCard name="Checkbox" />
      return <Checkbox native defaultChecked aria-label="Save" />
    case 'ReviewGlass':
      return <GlassExample />
    case 'ReviewCard':
      if (!ios) return <ComponentCard name="CardElevated" />
      return (
        <Card native variant="elevated" width={160}>
          <Card.Header>
            <Text>Saved trips</Text>
          </Card.Header>
        </Card>
      )
    case 'ReviewSurface':
      return ios ? (
        <Surface native filled rounded width={160} padding={16}>
          <Text>Trip details</Text>
        </Surface>
      ) : (
        <>
          <Image
            src="asset:/live-landscape.jpg"
            alt="Morning light"
            width="100%"
            height={260}
            objectFit="contain"
          />
          <Surface native filled position="absolute" padding={16}>
            <Text>Trip details</Text>
          </Surface>
        </>
      )
    case 'ReviewImage':
      return (
        <Image
          src={ios ? require('./live-landscape.jpg') : 'asset:/live-landscape.jpg'}
          alt="Morning light"
          width="100%"
          height={260}
          objectFit="contain"
        />
      )
    case 'ReviewLinearGradient':
      return (
        <LinearGradient
          width="100%"
          height={354}
          colors={gradientColors}
          start={[0, 0]}
          end={[1, 1]}
        />
      )
    case 'ReviewField':
      return (
        <Field
          name="trip"
          width="100%"
          {...(ios && ({ flexDirection: 'row', alignItems: 'center', gap: 8 } as const))}
        >
          <Field.Label>Trip title</Field.Label>
          <Input
            native
            placeholder={ios ? 'Name' : undefined}
            {...(ios && { style: { flex: 1 } })}
          />
        </Field>
      )
    case 'ReviewLabel':
      return <Label>Trip title</Label>
    case 'ReviewText':
      return <Text>Central Station</Text>
    case 'ReviewShapes':
      return (
        <XStack gap={16}>
          <Circle size={48} backgroundColor="color" />
          <Square size={48} backgroundColor="color" />
        </XStack>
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
                <Text color="color" fontSize={22} fontWeight="500">
                  {initials}
                </Text>
              </Avatar.Fallback>
            </Avatar>
          ))}
        </XStack>
      )
    case 'ReviewBadge': {
      if (!ios) return <Badge count={3} alignSelf="center" />
      const { decorateBadge } = require('@thestralui/expo-ui/badge')
      const {
        Host,
        List,
        Text: SwiftText,
      } = require('@expo/ui/swift-ui') as typeof import('@expo/ui/swift-ui')
      return (
        <Host style={{ flex: 1 }}>
          <List>
            <Badge decorateBadge={decorateBadge} asChild count={3}>
              <SwiftText>Saved</SwiftText>
            </Badge>
          </List>
        </Host>
      )
    }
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
        <Text>Cedar Loop</Text>
      ) : (
        <Empty size="lg">
          <Empty.Icon>
            {ios ? <SystemSymbol name="backpack" size={56} /> : <Backpack size={48} />}
          </Empty.Icon>
          <Empty.Title>No saved trails</Empty.Title>
          <Empty.Description>
            Save a trail to find it here when you plan your next walk.
          </Empty.Description>
          <Empty.Actions>
            <Button
              native
              variant={ios ? 'plain' : undefined}
              size={ios ? 'sm' : undefined}
              onPress={() => setSaved(true)}
            >
              Save Cedar Loop
            </Button>
          </Empty.Actions>
        </Empty>
      )
    case 'ReviewKbd':
      return (
        <YStack gap="4">
          <XStack items="center" justify="space-between" gap="5">
            <Text>Find in document</Text>
            <Kbd keys={['Mod', 'F']} />
          </XStack>
          <XStack items="center" justify="space-between" gap="5">
            <Text>Close</Text>
            <Kbd>Esc</Kbd>
          </XStack>
        </YStack>
      )
    case 'ReviewSkeleton':
      return <Skeleton shape="text" width={200} aria-label="Loading article summary" />
    case 'ReviewAspectRatio':
      return (
        <AspectRatio width={320} ratio={16 / 9}>
          <Image
            src={ios ? require('./live-landscape.jpg') : 'asset:/live-landscape.jpg'}
            alt="Morning light"
            width="100%"
            height="100%"
            objectFit="cover"
          />
        </AspectRatio>
      )
  }
}

export function ReviewCases({ name }: { name: ReviewName }) {
  const dark = useThemeName().startsWith('dark')
  if (name === 'ReviewNavigationTabs' || name === 'ReviewSheet') {
    return (
      <ReviewNavigation
        name={name === 'ReviewSheet' ? 'SheetMedium' : 'NavigationTabs'}
      />
    )
  }
  const full =
    name === 'ReviewAlertDialog' ||
    (ios && (name === 'ReviewDialog' || name === 'ReviewPopover'))
  const card =
    (name in cardExamples && (ios || name !== 'ReviewListItem')) ||
    name === 'ReviewCollapsible' ||
    name === 'ReviewCard' ||
    (!ios && name === 'ReviewCheckbox')
  const background =
    ios && (name === 'ReviewSurface' || name === 'ReviewCard')
      ? PlatformColor('systemGroupedBackgroundColor')
      : full || card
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
  if (ios && name === 'ReviewBadge') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: background }}>
        <Sample name={name} />
      </SafeAreaView>
    )
  }
  if (name === 'ReviewFastList' || name === 'ReviewScrollView') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: background }}>
        {name === 'ReviewFastList' ? (
          <FastList
            renderList={renderList}
            data={books}
            style={{ flex: 1 }}
            estimatedItemSize={ios ? 44 : 56}
            ItemSeparatorComponent={null}
            renderItem={({ item }) => <ListItem native title={item} />}
          />
        ) : (
          <ScrollView>
            {Array.from({ length: 20 }, (_, index) => (
              <YStack key={index} height={64} items="center" justify="center">
                <Text>Chapter {index + 1}</Text>
              </YStack>
            ))}
          </ScrollView>
        )}
      </SafeAreaView>
    )
  }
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
