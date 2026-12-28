import { useState } from 'react'
import { Adapt, Sheet, XStack, YStack } from 'thestralui'
import { Select, AltSelect } from '../components/Select'

type Mode = 'default' | 'adapt' | 'alt'
const choices = ['Apple', 'Banana', 'Orange']
function SkinnedField({
  mode,
  onPressTrigger,
  onPressItem,
}: {
  mode: Mode
  onPressTrigger?: () => void
  onPressItem?: () => void
}) {
  const skin = mode === 'alt' ? AltSelect : Select
  const [value, setValue] = useState(mode === 'alt' ? 'orange' : 'apple')
  const prefix = 'select-skin-' + mode
  const Root = skin
  return (
    <Root
      value={value}
      onValueChange={setValue}
      size={mode === 'default' ? 'sm' : mode === 'alt' ? 'lg' : undefined}
    >
      <Root.Trigger
        aria-label={mode + ' selection'}
        testID={prefix + '-trigger'}
        width={mode === 'default' ? 190 : 220}
        onMouseDown={onPressTrigger}
      >
        <Root.Value placeholder="Choose a selection" />
        <Root.Icon />
      </Root.Trigger>
      {mode === 'adapt' && (
        <Adapt when={true}>
          <Sheet modal snapPoints={[50]} dismissOnSnapToBottom>
            <Sheet.Overlay />
            <Sheet.Handle />
            <Sheet.Container testID="select-skin-sheet">
              <Sheet.Background />
              <Sheet.ScrollView>
                <Adapt.Contents />
              </Sheet.ScrollView>
            </Sheet.Container>
          </Sheet>
        </Adapt>
      )}
      <Root.Content>
        {mode !== 'adapt' && <Root.ScrollUpButton />}
        <Root.Viewport testID={prefix + '-viewport'}>
          {mode !== 'adapt' && <Root.Indicator />}
          <Root.Group>
            <Root.Label>Options</Root.Label>
            {choices.map((title) => {
              const key = title.toLowerCase()
              return (
                <Root.Item
                  key={key}
                  value={key}
                  disabled={key === 'orange'}
                  testID={prefix + '-' + key}
                  onPress={key === 'banana' ? onPressItem : undefined}
                >
                  <Root.ItemText>{title}</Root.ItemText>
                  <Root.ItemIndicator />
                </Root.Item>
              )
            })}
          </Root.Group>
        </Root.Viewport>
        {mode !== 'adapt' && <Root.ScrollDownButton />}
      </Root.Content>
    </Root>
  )
}
export function SelectSkin() {
  const [presses, setPresses] = useState(0)
  const [selections, setSelections] = useState(0)
  return (
    <YStack p="4" gap="5" items="center">
      <XStack gap="4" justify="center" flexWrap="wrap" items="flex-start">
        <SkinnedField
          mode="default"
          onPressTrigger={() => setPresses((n) => n + 1)}
          onPressItem={() => setSelections((n) => n + 1)}
        />
        <SkinnedField mode="alt" />
      </XStack>
      <YStack testID="select-skin-caller-handlers">
        {presses}:{selections}
      </YStack>
      <SkinnedField mode="adapt" />
    </YStack>
  )
}
