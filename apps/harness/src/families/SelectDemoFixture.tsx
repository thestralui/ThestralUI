import { Check, ChevronDown, ChevronUp } from 'thestralui/icons'
import {
  Select,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectIcon,
  SelectGroup,
  SelectLabel,
  SelectItem,
  SelectItemText,
  SelectItemIndicator,
  SelectIndicator,
  SelectSeparator,
  SelectViewport,
  SelectScrollUpButton,
  SelectScrollDownButton,
  ForwardSelectContext,
  SelectProvider,
  SelectItemParentProvider,
  SelectItemContextProvider,
  SelectNativeComponentContext,
  SelectZIndexContext,
  SelectTriggerFrame,
  SelectValueFrame,
  SelectGroupFrame,
  SelectLabelFrame,
  SelectItemFrame,
  SelectItemTextFrame,
  SelectItemIndicatorFrame,
  SelectIndicatorFrame,
  SelectViewportFrame,
  SelectScrollButtonFrame,
} from '@thestralui/ui/components/forms/select/index'
import {
  Select as UiSelect,
  SelectRoot as UiSelectRoot,
  SelectTrigger as UiSelectTrigger,
  SelectValue as UiSelectValue,
  SelectIcon as UiSelectIcon,
  SelectGroup as UiSelectGroup,
  SelectLabel as UiSelectLabel,
  SelectItem as UiSelectItem,
  SelectItemText as UiSelectItemText,
  SelectItemIndicator as UiSelectItemIndicator,
  SelectIndicator as UiSelectIndicator,
  SelectSeparator as UiSelectSeparator,
  SelectViewport as UiSelectViewport,
  SelectScrollUpButton as UiSelectScrollUpButton,
  SelectScrollDownButton as UiSelectScrollDownButton,
  ForwardSelectContext as UiForwardSelectContext,
  SelectProvider as UiSelectProvider,
  SelectItemParentProvider as UiSelectItemParentProvider,
  SelectItemContextProvider as UiSelectItemContextProvider,
  SelectNativeComponentContext as UiSelectNativeComponentContext,
  SelectZIndexContext as UiSelectZIndexContext,
  SelectTriggerFrame as UiSelectTriggerFrame,
  SelectValueFrame as UiSelectValueFrame,
  SelectGroupFrame as UiSelectGroupFrame,
  SelectLabelFrame as UiSelectLabelFrame,
  SelectItemFrame as UiSelectItemFrame,
  SelectItemTextFrame as UiSelectItemTextFrame,
  SelectItemIndicatorFrame as UiSelectItemIndicatorFrame,
  SelectIndicatorFrame as UiSelectIndicatorFrame,
  SelectViewportFrame as UiSelectViewportFrame,
  SelectScrollButtonFrame as UiSelectScrollButtonFrame,
} from 'thestralui/unstyled'
import {
  Select as BundleSelect,
  SelectRoot as BundleSelectRoot,
  SelectTrigger as BundleSelectTrigger,
  SelectValue as BundleSelectValue,
  SelectIcon as BundleSelectIcon,
  SelectGroup as BundleSelectGroup,
  SelectLabel as BundleSelectLabel,
  SelectItem as BundleSelectItem,
  SelectItemText as BundleSelectItemText,
  SelectItemIndicator as BundleSelectItemIndicator,
  SelectIndicator as BundleSelectIndicator,
  SelectSeparator as BundleSelectSeparator,
  SelectViewport as BundleSelectViewport,
  SelectScrollUpButton as BundleSelectScrollUpButton,
  SelectScrollDownButton as BundleSelectScrollDownButton,
  ForwardSelectContext as BundleForwardSelectContext,
  SelectProvider as BundleSelectProvider,
  SelectItemParentProvider as BundleSelectItemParentProvider,
  SelectItemContextProvider as BundleSelectItemContextProvider,
  SelectNativeComponentContext as BundleSelectNativeComponentContext,
  SelectZIndexContext as BundleSelectZIndexContext,
  SelectTriggerFrame as BundleSelectTriggerFrame,
  SelectValueFrame as BundleSelectValueFrame,
  SelectGroupFrame as BundleSelectGroupFrame,
  SelectLabelFrame as BundleSelectLabelFrame,
  SelectItemFrame as BundleSelectItemFrame,
  SelectItemTextFrame as BundleSelectItemTextFrame,
  SelectItemIndicatorFrame as BundleSelectItemIndicatorFrame,
  SelectIndicatorFrame as BundleSelectIndicatorFrame,
  SelectViewportFrame as BundleSelectViewportFrame,
  SelectScrollButtonFrame as BundleSelectScrollButtonFrame,
} from 'thestralui'
import { useId, useState } from 'react'
import {
  Adapt,
  isWeb,
  Sheet,
  styled,
  Text,
  YStack,
  useSelectContext,
  useSelectItemParentContext,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    Select: Select,
    Root: SelectRoot,
    Trigger: SelectTrigger,
    Value: SelectValue,
    Icon: SelectIcon,
    Group: SelectGroup,
    Label: SelectLabel,
    Item: SelectItem,
    ItemText: SelectItemText,
    ItemIndicator: SelectItemIndicator,
    Indicator: SelectIndicator,
    Separator: SelectSeparator,
    Viewport: SelectViewport,
    ScrollUp: SelectScrollUpButton,
    ScrollDown: SelectScrollDownButton,
    Forward: ForwardSelectContext,
    Provider: SelectProvider,
    ItemParent: SelectItemParentProvider,
    ItemContext: SelectItemContextProvider,
    NativeComponent: SelectNativeComponentContext,
    Layer: SelectZIndexContext,
    TriggerFrame: SelectTriggerFrame,
    ValueFrame: SelectValueFrame,
    GroupFrame: SelectGroupFrame,
    LabelFrame: SelectLabelFrame,
    ItemFrame: SelectItemFrame,
    ItemTextFrame: SelectItemTextFrame,
    ItemIndicatorFrame: SelectItemIndicatorFrame,
    IndicatorFrame: SelectIndicatorFrame,
    ViewportFrame: SelectViewportFrame,
    ScrollButtonFrame: SelectScrollButtonFrame,
  },
  {
    label: 'UI',
    Select: UiSelect,
    Root: UiSelectRoot,
    Trigger: UiSelectTrigger,
    Value: UiSelectValue,
    Icon: UiSelectIcon,
    Group: UiSelectGroup,
    Label: UiSelectLabel,
    Item: UiSelectItem,
    ItemText: UiSelectItemText,
    ItemIndicator: UiSelectItemIndicator,
    Indicator: UiSelectIndicator,
    Separator: UiSelectSeparator,
    Viewport: UiSelectViewport,
    ScrollUp: UiSelectScrollUpButton,
    ScrollDown: UiSelectScrollDownButton,
    Forward: UiForwardSelectContext,
    Provider: UiSelectProvider,
    ItemParent: UiSelectItemParentProvider,
    ItemContext: UiSelectItemContextProvider,
    NativeComponent: UiSelectNativeComponentContext,
    Layer: UiSelectZIndexContext,
    TriggerFrame: UiSelectTriggerFrame,
    ValueFrame: UiSelectValueFrame,
    GroupFrame: UiSelectGroupFrame,
    LabelFrame: UiSelectLabelFrame,
    ItemFrame: UiSelectItemFrame,
    ItemTextFrame: UiSelectItemTextFrame,
    ItemIndicatorFrame: UiSelectItemIndicatorFrame,
    IndicatorFrame: UiSelectIndicatorFrame,
    ViewportFrame: UiSelectViewportFrame,
    ScrollButtonFrame: UiSelectScrollButtonFrame,
  },
  {
    label: 'Bundle',
    Select: BundleSelect,
    Root: BundleSelectRoot,
    Trigger: BundleSelectTrigger,
    Value: BundleSelectValue,
    Icon: BundleSelectIcon,
    Group: BundleSelectGroup,
    Label: BundleSelectLabel,
    Item: BundleSelectItem,
    ItemText: BundleSelectItemText,
    ItemIndicator: BundleSelectItemIndicator,
    Indicator: BundleSelectIndicator,
    Separator: BundleSelectSeparator,
    Viewport: BundleSelectViewport,
    ScrollUp: BundleSelectScrollUpButton,
    ScrollDown: BundleSelectScrollDownButton,
    Forward: BundleForwardSelectContext,
    Provider: BundleSelectProvider,
    ItemParent: BundleSelectItemParentProvider,
    ItemContext: BundleSelectItemContextProvider,
    NativeComponent: BundleSelectNativeComponentContext,
    Layer: BundleSelectZIndexContext,
    TriggerFrame: BundleSelectTriggerFrame,
    ValueFrame: BundleSelectValueFrame,
    GroupFrame: BundleSelectGroupFrame,
    LabelFrame: BundleSelectLabelFrame,
    ItemFrame: BundleSelectItemFrame,
    ItemTextFrame: BundleSelectItemTextFrame,
    ItemIndicatorFrame: BundleSelectItemIndicatorFrame,
    IndicatorFrame: BundleSelectIndicatorFrame,
    ViewportFrame: BundleSelectViewportFrame,
    ScrollButtonFrame: BundleSelectScrollButtonFrame,
  },
]

type Parts = (typeof variants)[number]

export function SelectDemoFixture() {
  return (
    <DemoVariants title="Schedule a delivery" variants={variants}>
      {(parts) => <DeliveryPicker {...parts} />}
    </DemoVariants>
  )
}

const morning = ['8 AM', '9 AM', '10 AM', '11 AM']
const afternoon = ['12 PM', '1 PM', '2 PM', '3 PM', '4 PM', '5 PM']

// The unstyled surfaces accept a custom host for the browser's native field.
// The bundle supplies its own themed field inside SelectRoot.
const DayField = styled(Text, {
  displayName: 'DeliveryDay',
  render: 'select',
  minHeight: 44,
  width: '100%',
  variants: { size: { true: { fontSize: '4' } } } as const,
  padding: '2',
  borderColor: 'border-color',
  borderWidth: 1,
  borderRadius: '3',
  backgroundColor: 'background',
})

function DeliveryPicker(parts: Parts) {
  const { Select, Root, Trigger, Value, Icon, Layer, NativeComponent } = parts
  const [day, setDay] = useState('Friday')
  const [time, setTime] = useState('9 AM')
  return (
    <YStack gap="3">
      <Text>Delivery day</Text>
      <NativeComponent.Provider value={DayField}>
        <Root value={day} onValueChange={setDay} native={isWeb}>
          <Trigger aria-label="Delivery day" p="2">
            <Value />
          </Trigger>
          <Adapt platform="native" when>
            <Sheet modal snapPoints={[45]} dismissOnSnapToBottom>
              <Sheet.Overlay />
              <Sheet.Container>
                <Sheet.Background />
                <Adapt.Contents />
              </Sheet.Container>
            </Sheet>
          </Adapt>
          <Select.Content>
            <Select.Viewport>
              {['Friday', 'Saturday', 'Sunday'].map((option) => (
                <Select.Item key={option} value={option} p="3">
                  <Select.ItemText>{option}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Root>
      </NativeComponent.Provider>
      <Text>Delivery window</Text>
      <Layer.Provider value={100_100}>
        <Select value={time} onValueChange={setTime} renderValue={(value) => value}>
          <Trigger
            aria-label="Delivery window"
            p="3"
            gap="2"
            borderWidth={1}
            borderColor="border-color"
          >
            <Value />
            <Icon>
              <ChevronDown size={16} />
            </Icon>
          </Trigger>
          <Adapt platform="native" when>
            <Sheet modal snapPoints={[65]} dismissOnSnapToBottom>
              <Sheet.Overlay />
              <Sheet.Container>
                <Sheet.Background />
                <Adapt.Contents />
              </Sheet.Container>
            </Sheet>
          </Adapt>
          <TimeOptions {...parts} />
          <Receipt {...parts} day={day} />
        </Select>
      </Layer.Provider>
    </YStack>
  )
}

function TimeOptions({
  Select,
  Forward,
  ScrollUp,
  ScrollDown,
  ScrollButtonFrame,
  Viewport,
  Group,
  Label,
  Item,
  ItemText,
  ItemIndicator,
  Indicator,
  Separator,
}: Parts) {
  const context = useSelectContext()
  const items = useSelectItemParentContext()
  return (
    <Select.Content>
      <Forward context={context} itemContext={items}>
        <ScrollUp>
          <ScrollButtonFrame backgroundColor="background" alignItems="center">
            <ChevronUp size={16} />
          </ScrollButtonFrame>
        </ScrollUp>
        <Viewport backgroundColor="background" maxHeight={240} minWidth={210}>
          {isWeb && <Indicator borderWidth={1} borderColor="color-8" borderRadius="3" />}
          {[morning, afternoon].map((times, index) => (
            <Group key={times[0]}>
              {index > 0 && <Separator height={1} backgroundColor="border-color" />}
              <Label p="2">{index === 0 ? 'Morning' : 'Afternoon'}</Label>
              {times.map((time) => (
                <Item key={time} value={time} gap="2" p="3">
                  <ItemText>{time}</ItemText>
                  <ItemIndicator>
                    <Check size={16} />
                  </ItemIndicator>
                </Item>
              ))}
            </Group>
          ))}
        </Viewport>
        <ScrollDown>
          <ScrollButtonFrame backgroundColor="background" alignItems="center">
            <ChevronDown size={16} />
          </ScrollButtonFrame>
        </ScrollDown>
      </Forward>
    </Select.Content>
  )
}

// Reuse the selected item in a read-only receipt. Keep this scope out of
// the interactive list so the preview cannot register a duplicate option.
const receiptScope = 'delivery-receipt'

function Receipt(parts: Parts & { day: string }) {
  const { Provider, ItemParent, ItemContext, TriggerFrame, ValueFrame } = parts
  const context = useSelectContext()
  const items = useSelectItemParentContext()
  const id = useId()
  const [expanded, setExpanded] = useState(false)
  const [time] = context.selectedValues
  return (
    <YStack gap="2">
      <TriggerFrame
        aria-expanded={expanded}
        onPress={() => setExpanded(!expanded)}
        p="3"
        borderWidth={1}
        borderColor="border-color"
        borderRadius="3"
      >
        <ValueFrame>{expanded ? 'Hide booking' : 'Review booking'}</ValueFrame>
      </TriggerFrame>
      {expanded && (
        <Provider scope={receiptScope} {...context}>
          <ItemParent scope={receiptScope} {...items}>
            <ItemContext
              scope={receiptScope}
              value={time}
              textId={id}
              isSelected={items.selectedValues.includes(time)}
            >
              <BookingDetails {...parts} />
            </ItemContext>
          </ItemParent>
        </Provider>
      )}
    </YStack>
  )
}

function BookingDetails({
  day,
  ViewportFrame,
  GroupFrame,
  LabelFrame,
  ItemFrame,
  ItemTextFrame,
  ItemIndicator,
  ItemIndicatorFrame,
  IndicatorFrame,
}: Parts & { day: string }) {
  const { selectedValues } = useSelectContext(receiptScope)
  return (
    <ViewportFrame p="3" borderWidth={1} borderColor="border-color" borderRadius="3">
      <GroupFrame gap="2">
        <LabelFrame>{day}</LabelFrame>
        <ItemFrame gap="2" p="2">
          <IndicatorFrame height="100%" width={3} backgroundColor="color-8" />
          <ItemTextFrame>{selectedValues[0]}</ItemTextFrame>
          <ItemIndicator scope={receiptScope}>
            <ItemIndicatorFrame backgroundColor="color-3" p="1" borderRadius="2">
              <Text>Selected</Text>
            </ItemIndicatorFrame>
          </ItemIndicator>
        </ItemFrame>
      </GroupFrame>
    </ViewportFrame>
  )
}
