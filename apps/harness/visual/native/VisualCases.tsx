import { useEffect, useState, type ComponentType } from 'react'
import { AccessibilityInfo, Linking, PixelRatio, Platform, StatusBar } from 'react-native'
import {
  Avatar,
  Button,
  ContextMenu,
  Menu,
  Theme,
  Tooltip,
  useThemeName,
  XStack,
  YStack,
} from 'thestralui'
import { GlassFixture } from '../../src/families/GlassFixture'
import { families } from '../../../../tests/visual/matrix'
import { AccordionFixture } from '../../src/families/AccordionFixture'
import { AlertFixture } from '../../src/families/AlertFixture'
import { AlertDialogFixture } from '../../src/families/AlertDialogFixture'
import { StyledAnchor } from '../../src/usecases/StyledAnchor'
import { AspectRatioFixture } from '../../src/families/AspectRatioFixture'
import { BadgeFixture } from '../../src/families/BadgeFixture'
import { BreadcrumbsFixture } from '../../src/families/BreadcrumbsFixture'
import { ButtonFixture } from '../../src/families/ButtonFixture'
import { CardFixture } from '../../src/families/CardFixture'
import { CheckboxFixture } from '../../src/families/CheckboxFixture'
import { ChipFixture } from '../../src/families/ChipFixture'
import { DialogFixture } from '../../src/families/DialogFixture'
import { EmptyFixture } from '../../src/families/EmptyFixture'
import { FieldFixture } from '../../src/families/FieldFixture'
import { FormsFixture } from '../../src/families/FormsFixture'
import { GroupFixture } from '../../src/families/GroupFixture'
import { HeadingsFixture } from '../../src/families/HeadingsFixture'
import { ImageFixture } from '../../src/families/ImageFixture'
import { InputsFixture } from '../../src/families/InputsFixture'
import { KbdFixture } from '../../src/families/KbdFixture'
import { LabelFixture } from '../../src/families/LabelFixture'
import { LinearGradientFixture } from '../../src/families/LinearGradientFixture'
import { ListItemFixture } from '../../src/families/ListItemFixture'
import { PopoverFixture } from '../../src/families/PopoverFixture'
import { ProgressFirstPaint } from '../../src/usecases/ProgressFirstPaint'
import { RadioGroupFixture } from '../../src/families/RadioGroupFixture'
import { ScrollViewRefCase } from '../../src/usecases/ScrollViewRefCase'
import { SelectFixture } from '../../src/families/SelectFixture'
import { SeparatorFixture } from '../../src/families/SeparatorFixture'
import { ShapesFixture } from '../../src/families/ShapesFixture'
import { SheetFixture } from '../../src/families/SheetFixture'
import { SkeletonFixture } from '../../src/families/SkeletonFixture'
import { SliderFixture } from '../../src/families/SliderFixture'
import { SpinnerFixture } from '../../src/families/SpinnerFixture'
import { StacksFixture } from '../../src/families/StacksFixture'
import { SwitchFixture } from '../../src/families/SwitchFixture'
import { TabsFixture } from '../../src/families/TabsFixture'
import { TextFixture } from '../../src/families/TextFixture'
import { ToastMultipleCase } from '../../src/usecases/ToastMultipleCase'
import { ToggleGroupFixture } from '../../src/families/ToggleGroupFixture'

// Use a raster of the web fixture's SVG mark with the native Image component.
function NativeAvatar() {
  const dark = useThemeName().startsWith('dark')
  return (
    <XStack gap="3">
      {['First profile', 'Second profile'].map((label, index) => (
        <Avatar key={label} size={index === 0 ? '24' : '20'} circular>
          <Avatar.Image
            src={require('./avatar-mark.png')}
            alt={label}
            tintColor={dark ? 'white' : 'black'}
          />
          <Avatar.Fallback backgroundColor="color-4" />
        </Avatar>
      ))}
    </XStack>
  )
}

// The native adapter reads direct children before React renders RecordMenuItems.
function NativeMenu({ context = false }: { context?: boolean }) {
  const Actions = context ? ContextMenu : Menu
  return (
    <Actions>
      <Actions.Trigger key="trigger" asChild>
        <Button>{context ? 'Context target' : 'Open'}</Button>
      </Actions.Trigger>
      <Actions.Content key="content">
        <Actions.Item key="inspect" textValue="Inspect record">
          <Actions.ItemTitle>Inspect record</Actions.ItemTitle>
        </Actions.Item>
        <Actions.Item key="read-only" disabled textValue="Read only">
          <Actions.ItemTitle>Read only</Actions.ItemTitle>
        </Actions.Item>
        <Actions.Item key="remove" destructive textValue="Remove record">
          <Actions.ItemTitle>Remove record</Actions.ItemTitle>
        </Actions.Item>
        <Actions.Separator key="divider" />
        <Actions.CheckboxItem key="pinned" checked textValue="Pinned">
          <Actions.ItemTitle>Pinned</Actions.ItemTitle>
        </Actions.CheckboxItem>
        <Actions.CheckboxItem key="archived" checked={false} textValue="Archived">
          <Actions.ItemTitle>Archived</Actions.ItemTitle>
        </Actions.CheckboxItem>
      </Actions.Content>
    </Actions>
  )
}

// TooltipGroup deliberately renders null on native. Exercise the triggers directly.
function NativeTooltip() {
  return (
    <YStack gap="2" items="center">
      {(['top-end', 'bottom-start'] as const).map((placement) => (
        <Tooltip key={placement} placement={placement}>
          <Tooltip.Trigger asChild>
            <Button>{placement} target</Button>
          </Tooltip.Trigger>
        </Tooltip>
      ))}
    </YStack>
  )
}

type Family = keyof typeof families
const fixtures: Record<Family, ComponentType> = {
  Accordion: AccordionFixture,
  Alert: AlertFixture,
  AlertDialog: AlertDialogFixture,
  Anchor: StyledAnchor,
  AspectRatio: AspectRatioFixture,
  Avatar: NativeAvatar,
  Badge: BadgeFixture,
  Breadcrumbs: BreadcrumbsFixture,
  Button: ButtonFixture,
  Card: CardFixture,
  Checkbox: CheckboxFixture,
  Chip: ChipFixture,
  ContextMenu: () => <NativeMenu context />,
  Dialog: DialogFixture,
  Empty: EmptyFixture,
  Field: FieldFixture,
  Forms: FormsFixture,
  Group: GroupFixture,
  Headings: HeadingsFixture,
  Image: ImageFixture,
  Inputs: InputsFixture,
  Kbd: KbdFixture,
  Label: LabelFixture,
  LinearGradient: LinearGradientFixture,
  ListItem: ListItemFixture,
  Menu: NativeMenu,
  Popover: PopoverFixture,
  Progress: ProgressFirstPaint,
  RadioGroup: RadioGroupFixture,
  ScrollView: ScrollViewRefCase,
  Select: SelectFixture,
  Separator: SeparatorFixture,
  Shapes: ShapesFixture,
  Sheet: SheetFixture,
  Skeleton: SkeletonFixture,
  Slider: SliderFixture,
  Spinner: SpinnerFixture,
  Stacks: StacksFixture,
  Switch: SwitchFixture,
  Tabs: TabsFixture,
  Text: TextFixture,
  Toast: ToastMultipleCase,
  ToggleGroup: ToggleGroupFixture,
  Tooltip: NativeTooltip,
}

export function NativeVisualCases() {
  const [family, setFamily] = useState<Family>()
  const [motion, setMotion] = useState<boolean>()
  const scheme = useThemeName().split('_')[0]
  const config = Platform.OS
  useEffect(() => {
    const subscription = Linking.addEventListener('url', ({ url }) => {
      const name = /^thestralui-test-app:\/\/visual\/(\w+)$/.exec(url)?.[1]
      if (name && Object.hasOwn(fixtures, name)) setFamily(name as Family)
    })
    void AccessibilityInfo.isReduceMotionEnabled().then(setMotion)
    return () => subscription.remove()
  }, [])
  const Fixture = family && fixtures[family]
  const readiness = [
    config,
    scheme,
    motion ? 'reduced' : 'motion',
    PixelRatio.getFontScale(),
  ].join('-')
  return (
    <YStack flex={1} bg="background" testID={`native-visual-${readiness}`}>
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
      <Theme name="blue">
        {Fixture && (
          <YStack
            key={family}
            flex={1}
            testID={`native-visual-${family}`}
            gap="4"
            {...(family === 'Toast'
              ? {}
              : ({ items: 'center', justify: 'center' } as const))}
          >
            <Fixture />
            {family === 'Button' && <GlassFixture />}
          </YStack>
        )}
      </Theme>
    </YStack>
  )
}
