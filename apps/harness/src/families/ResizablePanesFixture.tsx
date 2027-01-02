import { useState } from 'react'
import { Text, YStack } from 'thestralui'
import { ResizablePanes } from 'thestralui/resizable-panes'
import { MessageProvider } from 'thestralui/styling'

export function ResizablePanesFixture() {
  const [ratio, setRatio] = useState(50)
  const [ends, setEnds] = useState(0)
  return (
    <YStack gap={12}>
      <ResizablePanes
        label="Files"
        testID="panes-drawn"
        native={false}
        style={{ height: 176 }}
        minFirst={128}
        minSecond={128}
        value={ratio}
        onValueChange={setRatio}
        onResizeEnd={() => setEnds((count) => count + 1)}
        first={
          <YStack padding={12} gap={8}>
            <Text fontWeight="600">Files</Text>
            <Text>Itinerary</Text>
            <Text>Tickets</Text>
          </YStack>
        }
        second={
          <YStack padding={12} gap={8}>
            <Text fontWeight="600">Itinerary</Text>
            <Text>Start at the museum and walk along the river.</Text>
          </YStack>
        }
      />
      <Text testID="panes-state">{`Files ${Math.round(ratio)}% · Resizes ${ends}`}</Text>
      <MessageProvider
        messages={{
          'panes.resize': 'تغيير حجم {label}',
          'panes.first': 'الجزء الأول {percent}',
          'panes.less': 'تصغير الجزء الأول',
          'panes.more': 'تكبير الجزء الأول',
        }}
      >
        <ResizablePanes
          label="الرسائل"
          testID="panes-system"
          native
          direction="rtl"
          locale="ar-EG-u-nu-arab"
          style={{ height: 176 }}
          first={
            <YStack padding={12} gap={8}>
              <Text fontWeight="600">الرسائل</Text>
              <Text>موعد القطار</Text>
              <Text>تذاكر المتحف</Text>
            </YStack>
          }
          second={
            <YStack padding={12} gap={8}>
              <Text fontWeight="600">موعد القطار</Text>
              <Text>ينطلق القطار في العاشرة صباحًا.</Text>
            </YStack>
          }
        />
      </MessageProvider>
    </YStack>
  )
}
