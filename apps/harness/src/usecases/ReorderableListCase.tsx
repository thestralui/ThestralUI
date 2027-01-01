import { useState } from 'react'
import { Text } from 'thestralui'
import { ReorderableList } from 'thestralui/reorderable-list'
import { isWeb, MessageProvider } from 'thestralui/styling'
import { ReorderableListFixture } from '../families/ReorderableListFixture'
import { DemoFrame } from '../families/DemoFrame'

function makeQueue() {
  const numbers = new Intl.NumberFormat('ar-EG-u-nu-arab')
  return Array.from({ length: 2000 }, (_, index) => ({
    id: index === 0 ? 'north' : `track-${index + 1}`,
    title: 'المقطع ' + numbers.format(index + 1),
  }))
}

export function ReorderableListCase() {
  const [queue] = useState(makeQueue)
  const [change, setChange] = useState('')
  return (
    <DemoFrame
      maxWidth={500}
      gap={12}
      padding={12}
      scrollTestID={isWeb ? undefined : 'lists-scroll'}
    >
      <ReorderableListFixture />
      <MessageProvider
        messages={{
          'card.move': 'نقل',
          'card.cancelMove': 'إلغاء النقل',
          'card.dropHere': 'إفلات هنا',
          'kit.next': 'التالي',
          'kit.previous': 'السابق',
          'reorder.up': 'نقل {label} لأعلى',
          'reorder.down': 'نقل {label} لأسفل',
          'reorder.moved': '{label} في الموضع {index} من {total}',
        }}
      >
        <ReorderableList
          testID="queue"
          label="قائمة الانتظار"
          native
          locale="ar-EG-u-nu-arab"
          direction="rtl"
          items={queue}
          getKey={(item) => item.id}
          getLabel={(item) => item.title}
          renderItem={(item) => <Text>{item.title}</Text>}
          onMove={(id, from, to) => setChange(`${id} · ${from} to ${to}`)}
        />
      </MessageProvider>
      <Text testID="queue-change">{change}</Text>
    </DemoFrame>
  )
}
