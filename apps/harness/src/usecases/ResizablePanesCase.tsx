import { ScrollView, Text, YStack } from 'thestralui'
import { ResizablePanes } from 'thestralui/resizable-panes'
import { ResizablePanesFixture } from '../families/ResizablePanesFixture'

export function ResizablePanesCase() {
  return (
    <ScrollView testID="panes-scroll" flex={1}>
      <YStack maxWidth={680} width="100%" padding={12} gap={12}>
        <ResizablePanesFixture />
        <ResizablePanes
          label="Notes"
          orientation="vertical"
          testID="panes-vertical"
          minFirst={80}
          minSecond={80}
          style={{ height: 252 }}
          first={<Text padding={12}>Morning plans</Text>}
          second={<Text padding={12}>Evening plans</Text>}
        />
      </YStack>
    </ScrollView>
  )
}
