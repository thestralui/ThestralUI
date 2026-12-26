import { useState } from 'react'
import {
  Button,
  Sheet,
  Text,
  ThestralUIProvider,
  Toast,
  View,
  styled,
  toast,
} from 'thestralui'
import config from './thestralui.config'

const shadow = '0px 2px 8px shadow-color'
const TokenShadow = styled(View, { w: 40, h: 40, boxShadow: shadow })
const cases = ['BoxShadow Token', 'Sheet', 'Toast'] as const

function SheetCase() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onPress={() => setOpen(true)}>Open</Button>
      <Sheet modal open={open} onOpenChange={setOpen} snapPoints={[40]}>
        <Sheet.Container>
          <Text>Sheet content</Text>
        </Sheet.Container>
      </Sheet>
    </>
  )
}

function ToastCase() {
  return (
    <Toast toasterId="expo-go" position="bottom-right" duration={60000}>
      <Toast.Viewport>
        <Toast.List
          renderItem={({ toast: item, index }) => (
            <Toast.Item toast={item} index={index} testID="toast-item">
              <Toast.Title>
                {typeof item.title === 'function' ? item.title() : item.title}
              </Toast.Title>
            </Toast.Item>
          )}
        />
      </Toast.Viewport>
      <Button
        testID="toast-show-button"
        onPress={() => toast('Swipe to dismiss', { toasterId: 'expo-go' })}
      >
        Show notification
      </Button>
    </Toast>
  )
}

export function App() {
  const [selected, select] = useState<(typeof cases)[number]>()
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <View flex={1} justify="center" p="4">
        {selected === undefined &&
          cases.map((name) => (
            <Button key={name} onPress={() => select(name)}>
              {name}
            </Button>
          ))}
        {selected === 'BoxShadow Token' && (
          <>
            <TokenShadow />
            <View w={40} h={40} boxShadow={shadow} />
            <Text>OK</Text>
          </>
        )}
        {selected === 'Sheet' && <SheetCase />}
        {selected === 'Toast' && <ToastCase />}
      </View>
    </ThestralUIProvider>
  )
}
