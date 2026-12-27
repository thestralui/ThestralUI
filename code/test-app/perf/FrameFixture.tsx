import { Profiler, useState } from 'react'
import {
  Button,
  Paragraph,
  ScrollView,
  ThestralUIProvider,
  YStack,
  styled,
} from 'thestralui'
import config from '../src/thestralui.config'

const Row = styled(Paragraph, { paddingVertical: 10, fontSize: 16 })

// Only the disposable canary replaces this value with the configured delay.
const pressDelayUs = 0
let commits = 0
function mark(message: string) {
  // Metro may strip console calls in a release build.
  ;(
    globalThis as typeof globalThis & {
      nativeLoggingHook: (message: string, level: number) => void
    }
  ).nativeLoggingHook(message, 1)
}

function onRender() {
  mark('UldCommit ' + ++commits)
}

export default function FrameFixture() {
  const [count, setCount] = useState(0)
  return (
    <Profiler id="frame-fixture" onRender={onRender}>
      <ThestralUIProvider config={config} defaultTheme="light">
        <YStack flex={1} paddingTop={48} paddingHorizontal={12} paddingBottom={32}>
          <Button
            testID="frame-review"
            accessibilityLabel="Review item"
            transition="quick"
            scale="1 press:0.94"
            onPress={() => {
              if (pressDelayUs) {
                const until = performance.now() + pressDelayUs / 1000
                while (performance.now() < until) {
                  // Burn JS thread time before scheduling the new label.
                }
              }
              mark('UldPress waitUs=' + pressDelayUs)
              setCount((value) => value + 1)
            }}
          >
            Review item
          </Button>
          <Paragraph testID="frame-count">Reviewed {count}</Paragraph>
          <ScrollView testID="frame-scroll">
            {Array.from({ length: 200 }, (_, index) => (
              <Row key={index} testID={'frame-row-' + index}>
                Inventory item {index + 1}
              </Row>
            ))}
          </ScrollView>
        </YStack>
      </ThestralUIProvider>
    </Profiler>
  )
}
