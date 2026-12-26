import { Select, type SelectContextValue } from '@thestralui/select'
import { styled } from 'thestralui'

const Trigger = styled(Select.Trigger, {
  padding: '2',
})
const Value = styled(Select.Value, {
  color: 'color',
})
const Icon = styled(Select.Icon, { width: 16 })
const Group = styled(Select.Group, {
  gap: '1',
})
const Label = styled(Select.Label, { fontWeight: '600' })
const Item = styled(Select.Item, {
  padding: '2',
})
const ItemText = styled(Select.ItemText, {
  color: 'color',
})
const ItemIndicator = styled(Select.ItemIndicator, { marginLeft: 'auto' })
const Indicator = styled(Select.Indicator, {
  backgroundColor: 'background',
})
const Viewport = styled(Select.Viewport, {
  backgroundColor: 'background',
})
const ScrollUp = styled(Select.ScrollUpButton, { height: 20 })
const ScrollDown = styled(Select.ScrollDownButton, { height: 20 })
const Separator = styled(Select.Separator, { height: 1 })

type Fruit = 'apple' | 'pear'

export const SelectPartsTypeTest = () => (
  <Select.Root<Fruit>
    defaultValue="apple"
    onValueChange={(value) => {
      const exact: Fruit = value
      void exact
    }}
  >
    <Trigger>
      <Value />
      <Icon />
    </Trigger>
    <Select.Content>
      <ScrollUp />
      <Viewport>
        <Indicator />
        <Group>
          <Label>Fruit</Label>
          <Item value="apple">
            <ItemText>Apple</ItemText>
            <ItemIndicator />
          </Item>
          <Separator />
          <Item value="pear">
            <ItemText>Pear</ItemText>
          </Item>
        </Group>
      </Viewport>
      <ScrollDown />
    </Select.Content>
  </Select.Root>
)

export const MultipleSelectTypeTest = () => (
  <Select.Root<Fruit, true>
    multiple
    value={['apple']}
    defaultValue={['pear']}
    onValueChange={(value, details) => {
      const exact: Fruit[] = value
      const reason: 'item-press' | 'keyboard' | 'native-change' = details.reason
      void exact
      void reason
    }}
    onOpenChange={(_open, details) => {
      const reason:
        | 'trigger-press'
        | 'keyboard'
        | 'outside-press'
        | 'escape-key'
        | 'item-press' = details.reason
      void reason
    }}
    onActiveChange={(_value, details) => {
      const index: number = details.index
      const reason: 'item-hover' | 'list-navigation' | 'keyboard' = details.reason
      void index
      void reason
    }}
    renderValue={(value) => value.join(', ')}
  />
)

export const ExplicitSingleSelectTypeTest = () => (
  <Select.Root<Fruit, false>
    multiple={false}
    value="apple"
    onValueChange={(value) => {
      const exact: Fruit = value
      void exact
    }}
    renderValue={(value) => value}
  />
)

declare const runtimeMultiple: boolean

export const RuntimeMultipleSelectTypeTest = () => (
  <Select.Root<Fruit, boolean>
    multiple={runtimeMultiple}
    value={runtimeMultiple ? ['apple'] : 'apple'}
    onValueChange={(value) => {
      const exact: Fruit | Fruit[] = value
      void exact
    }}
  />
)

type Single = React.ComponentProps<typeof Select.Root<Fruit>>
type Multiple = React.ComponentProps<typeof Select.Root<Fruit, true>>
type ActiveDetails = Parameters<NonNullable<Single['onActiveChange']>>[1]
type MustBeFalse<T extends false> = T

export type InvalidSelectValue = MustBeFalse<
  'orange' extends Single['value'] ? true : false
>
export type InvalidSingleArrayValue = MustBeFalse<
  ['apple'] extends Single['value'] ? true : false
>
export type InvalidMultipleValue = MustBeFalse<
  'apple' extends Multiple['value'] ? true : false
>
export type InvalidMultipleDefaultValue = MustBeFalse<
  'apple' extends Multiple['defaultValue'] ? true : false
>
export type InvalidMultipleValueCallback = MustBeFalse<
  ((value: Fruit) => void) extends Multiple['onValueChange'] ? true : false
>
export type InvalidMultipleRenderValue = MustBeFalse<
  ((value: Fruit) => Fruit) extends Multiple['renderValue'] ? true : false
>
export type ActiveDetailsAreNotCancelable = MustBeFalse<
  'cancel' extends keyof ActiveDetails ? true : false
>
export type InvalidExplicitIndex = MustBeFalse<
  'index' extends keyof React.ComponentProps<typeof Item> ? true : false
>

export function acceptExistingSelectContext(
  context: Omit<SelectContextValue, 'onSheetViewportIdChange'>
): SelectContextValue {
  return context
}
