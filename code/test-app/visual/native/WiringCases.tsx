import '@thestralui/native/setup-burnt'
import { useEffect, useRef, useState } from 'react'
import { Platform, StyleSheet, View, type LayoutChangeEvent } from 'react-native'
import {
  Adapt,
  Button,
  Dialog,
  Popover,
  Select,
  Sheet,
  Slider,
  Spinner,
  Switch,
  Text,
  Toast,
  ToggleGroup,
  toast,
} from 'thestralui'
import { AndroidCenter } from './AndroidCenter'
import type { WiringCase } from './wiringRoster'

const variants = [
  'filled',
  'tinted',
  'bordered',
  'plain',
  'destructive',
  'glass',
] as const
const cardWidth = 160
function checkBounds({ nativeEvent: { layout } }: LayoutChangeEvent) {
  if (layout.width <= 0 || layout.x < 0 || layout.x + layout.width > cardWidth) {
    throw Error('The native control does not fit its 160 point card')
  }
}

function Notice({ plain }: { plain: boolean }) {
  useEffect(() => {
    const id = toast('Saved', {
      duration: plain ? 3500 : 30000,
      ...(!plain && {
        description: 'To Library',
        action: { label: 'Undo', onClick: () => {} },
        cancel: Platform.OS === 'ios' ? { label: 'Cancel' } : undefined,
      }),
    })
    return () => {
      toast.dismiss(id)
    }
  }, [plain])
  return (
    <Toast native>
      <Toast.List />
    </Toast>
  )
}

function Body() {
  return (
    <View style={{ height: 160, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 128, height: 64, backgroundColor: '#426bf2' }} />
    </View>
  )
}

function Field({ name }: { name: WiringCase }) {
  switch (name) {
    case 'NativeButtons':
      return (
        <View style={{ gap: 16 }}>
          {variants.map((variant) => (
            <Button
              key={variant}
              native
              variant={variant}
              size="md"
              width={cardWidth}
              height={48}
              onLayout={checkBounds}
              onPress={() => {}}
            >
              {variant === 'destructive' ? 'Delete' : 'Continue'}
            </Button>
          ))}
        </View>
      )
    case 'NativeSelect':
      return (
        <Select native defaultValue="blue">
          <Select.Trigger testID="color-picker" aria-label="Color">
            <Select.Value />
          </Select.Trigger>
          <Select.Content>
            <Select.Viewport>
              <Select.Item value="blue">
                <Select.ItemText>Blue</Select.ItemText>
              </Select.Item>
              <Select.Item value="red">
                <Select.ItemText>Red</Select.ItemText>
              </Select.Item>
              <Select.Item value="green" disabled>
                <Select.ItemText>Green</Select.ItemText>
              </Select.Item>
            </Select.Viewport>
          </Select.Content>
        </Select>
      )
    case 'NativeSlider':
    case 'NativeRange':
      return (
        <Slider
          native
          defaultValue={name === 'NativeRange' ? [20, 80] : [40]}
          min={0}
          max={100}
          step={1}
          aria-label="Volume"
          onLayout={checkBounds}
        />
      )
    case 'NativeSegments':
    case 'NativeMultiSegments': {
      const mode =
        name === 'NativeSegments'
          ? { type: 'single' as const, defaultValue: 'a' }
          : { type: 'multiple' as const, defaultValue: ['a', 'b'] }
      return (
        <ToggleGroup native {...mode} aria-label="Size" onLayout={checkBounds}>
          <ToggleGroup.Item value="a">Small</ToggleGroup.Item>
          <ToggleGroup.Item value="b">Large</ToggleGroup.Item>
        </ToggleGroup>
      )
    }
    case 'NativeSwitch':
      return (
        <Switch
          native
          defaultChecked
          aria-label="Alerts"
          nativeProps={{ onLayout: checkBounds, style: { alignSelf: 'center' } }}
        />
      )
    case 'NativeSpinner':
      return (
        <Spinner
          size="large"
          color="#426bf2"
          onLayout={checkBounds}
          // FrameLayout floors the origin of the odd-pixel drawable.
          style={
            Platform.OS === 'android'
              ? { marginBottom: StyleSheet.hairlineWidth }
              : undefined
          }
        />
      )
    case 'NativeDialog':
      return (
        <Dialog native open>
          <Dialog.Portal>
            <Dialog.Content padding={0}>
              <Body />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      )
    case 'NativePopover':
      return (
        <Popover native open>
          <Popover.Content padding={0}>
            <Body />
          </Popover.Content>
        </Popover>
      )
    case 'NativeToast':
    case 'NativeSnackbar':
      return <Notice plain={name === 'NativeToast'} />
  }
}

export function WiringCases({ name }: { name: WiringCase }) {
  const intrinsic = name === 'NativeSwitch' || name === 'NativeSelect'
  return (
    <View
      testID="narrow-card"
      style={{ width: cardWidth, alignItems: intrinsic ? 'center' : 'stretch' }}
    >
      {intrinsic ? (
        <AndroidCenter>
          <Field name={name} />
        </AndroidCenter>
      ) : (
        <Field name={name} />
      )}
    </View>
  )
}

// Interaction probes run separately so the reference frames stay untouched.
export function SliderFlick() {
  const [value, setValue] = useState(40)
  const [reversed, setReversed] = useState(false)
  const latest = useRef(value)
  return (
    <View
      style={{ width: cardWidth }}
      testID={reversed ? 'slider-reversed' : `slider-value-${value}`}
    >
      <Slider
        native
        value={[value]}
        min={0}
        max={100}
        step={1}
        aria-label="Volume"
        onValueChange={([next]) => {
          if (next < latest.current) setReversed(true)
          latest.current = next
          setValue(next)
        }}
      />
    </View>
  )
}

export function DialogPortals() {
  const [fruit, setFruit] = useState('apple')
  const [confirmed, setConfirmed] = useState(false)
  return (
    <Dialog native defaultOpen>
      <Dialog.Portal>
        <Dialog.Content padding={16} height={420} gap={16} aria-label="Edit order">
          <Select value={fruit} onValueChange={setFruit}>
            <Select.Trigger testID="dialog-choose" aria-label="Choose fruit">
              <Select.Value />
            </Select.Trigger>
            <Adapt when={true}>
              <Sheet modal snapPointsMode="fit" dismissOnSnapToBottom>
                <Sheet.Container>
                  <Sheet.Background />
                  <Adapt.Contents />
                </Sheet.Container>
              </Sheet>
            </Adapt>
            <Select.Content>
              <Select.Viewport>
                <Select.Group>
                  <Select.Item value="apple">
                    <Select.ItemText>Apple</Select.ItemText>
                  </Select.Item>
                  <Select.Item testID="dialog-pear" value="pear">
                    <Select.ItemText>Pear</Select.ItemText>
                  </Select.Item>
                </Select.Group>
              </Select.Viewport>
            </Select.Content>
          </Select>
          <Popover>
            <Popover.Trigger asChild>
              <Button testID="dialog-details">Details</Button>
            </Popover.Trigger>
            <Popover.Content>
              <Popover.Close asChild>
                <Button testID="dialog-confirm" onPress={() => setConfirmed(true)}>
                  Confirm
                </Button>
              </Popover.Close>
            </Popover.Content>
          </Popover>
          <Text testID={`dialog-${fruit}-${confirmed ? 'confirmed' : 'pending'}`}>
            {fruit}
          </Text>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}
