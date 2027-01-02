import { useState } from 'react'
import { Button, Text, XStack, YStack } from 'thestralui'
import { isWeb, MessageProvider } from 'thestralui/styling'
import { SwipeActionRow } from 'thestralui/swipe-action-row'
import { SwipeActionRowFixture } from '../families/SwipeActionRowFixture'
import { DemoFrame } from '../families/DemoFrame'

export function SwipeActionRowCase() {
  const [saved, setSaved] = useState(false)
  const [draft, setDraft] = useState<'ready' | 'confirm' | 'deleted'>('ready')
  return (
    <DemoFrame gap={16} scrollTestID={isWeb ? undefined : 'swipe-scroll'}>
      <SwipeActionRowFixture />
      <MessageProvider
        messages={{
          'swipe.show': 'عرض إجراءات {label}',
          'swipe.hide': 'إخفاء إجراءات {label}',
        }}
      >
        <SwipeActionRow
          testID="swipe-rtl"
          label="بطاقة الصعود"
          native={false}
          direction="rtl"
          action={{ title: 'حفظ', onPress: () => setSaved(true) }}
        >
          <Text testID="swipe-boarding" padding={12}>
            {saved ? 'تم الحفظ' : 'بطاقة الصعود'}
          </Text>
        </SwipeActionRow>
      </MessageProvider>
      {draft === 'deleted' ? (
        <Text>Draft deleted</Text>
      ) : (
        <SwipeActionRow
          testID="swipe-delete"
          label="Trip draft"
          native={false}
          disabled={draft === 'confirm'}
          action={{
            title: 'Delete',
            destructive: true,
            onPress: () => setDraft('confirm'),
          }}
        >
          <Text padding={12}>Trip draft</Text>
        </SwipeActionRow>
      )}
      {draft === 'confirm' && (
        <YStack gap={8}>
          <Text>Delete this draft?</Text>
          <XStack gap={8} flexWrap="wrap">
            <Button onPress={() => setDraft('ready')}>Cancel</Button>
            <Button onPress={() => setDraft('deleted')}>Confirm delete</Button>
          </XStack>
        </YStack>
      )}
    </DemoFrame>
  )
}
