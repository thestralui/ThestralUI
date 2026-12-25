import { useState } from 'react'
import {
  Modal,
  StyleSheet,
  Text,
  View,
  type ModalProps,
} from '../components/fixtureHosts'
import { Button, TooltipSimple, YStack } from 'thestralui'

function ModalLevel({
  label,
  animationType,
  transparent = false,
  depth,
}: Pick<ModalProps, 'animationType' | 'transparent'> & {
  label: string
  depth?: number
}) {
  const [open, setOpen] = useState(false)
  const [offset] = useState(() =>
    depth ? { top: Math.random() * 128 - 64, left: Math.random() * 128 - 64 } : undefined
  )
  const dismiss = () => setOpen(false)
  return (
    <>
      <Button onPress={() => setOpen(true)}>{label}</Button>
      <Modal
        visible={open}
        transparent={transparent}
        animationType={animationType}
        onRequestClose={dismiss}
      >
        <View style={[transparent ? styles.panel : styles.screen, offset]}>
          <Text>{depth ? `Layer ${depth}` : label}</Text>
          {depth && open ? (
            <ModalLevel label="Open next layer" transparent depth={depth + 1} />
          ) : null}
          <TooltipSimple label="Dismiss this layer">
            <Button onPress={dismiss}>
              {depth ? <Button.Text color="red">Close</Button.Text> : 'Close'}
            </Button>
          </TooltipSimple>
        </View>
      </Modal>
    </>
  )
}

export function TooltipInModal() {
  return (
    <YStack gap={10}>
      <ModalLevel label="Opaque modal" />
      <ModalLevel label="Transparent modal" transparent />
      {(['none', 'slide', 'fade'] as const).map((animationType) => (
        <ModalLevel
          key={animationType}
          label={`Animation ${animationType}`}
          animationType={animationType}
        />
      ))}
      <ModalLevel label="Nested modals" depth={1} transparent />
    </YStack>
  )
}

export const ZIndex = TooltipInModal

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  panel: {
    width: 300,
    height: 300,
    margin: 'auto',
    backgroundColor: 'white',
    borderWidth: 1,
    borderRadius: 10,
    borderColor: '#eee',
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
})
