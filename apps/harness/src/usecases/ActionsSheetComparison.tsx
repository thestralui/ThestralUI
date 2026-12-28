import { useRef, useState } from 'react'
import ActionSheet, { type ActionSheetRef } from 'react-native-actions-sheet'
import { Text, YStack } from 'thestralui'
import { Button } from '../components/Button'

const snapPoints = [25, 50, 100]

export function ActionsSheetComparison() {
  const control = useRef<ActionSheetRef>(null)
  const [index, recordSnap] = useState<number>()
  const [percent, recordPercent] = useState(0)
  return (
    <YStack gap="2">
      <Button testID="actions-sheet-trigger" onPress={() => control.current?.show()}>
        Open reference panel
      </Button>
      <Text testID="actions-sheet-snap">Actions Sheet snap: {index}</Text>
      <ActionSheet
        ref={control}
        gestureEnabled
        snapPoints={snapPoints}
        initialSnapIndex={2}
        onOpen={() => recordSnap(control.current?.currentSnapIndex())}
        onSnapIndexChange={recordSnap}
        onChange={recordPercent}
        containerStyle={{ maxHeight: '100%' }}
        testIDs={{
          root: 'actions-sheet-root',
          sheet: 'actions-sheet-frame',
          backdrop: 'actions-sheet-backdrop',
        }}
      >
        <YStack testID="actions-sheet-content" padding="4" minHeight={340}>
          <Text testID="actions-sheet-snap-indicator">Snap index: {index}</Text>
          <Text testID="actions-sheet-percent">Sheet open: {percent}%</Text>
          <Text>Drag down from here to change the reference snap position.</Text>
        </YStack>
      </ActionSheet>
    </YStack>
  )
}
