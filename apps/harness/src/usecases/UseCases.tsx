import { useMemo, useState } from 'react'
import { Button, Square, Theme, YStack } from 'thestralui'

export function UseCases() {
  const [accent, setAccent] = useState<'blue' | 'red'>('blue')
  const surface = useMemo(
    () => <Square testID="memoized-theme-surface" size={100} bg="background" />,
    []
  )
  return (
    <YStack>
      <Theme name={accent}>
        {surface}
        <Button onPress={() => setAccent(accent === 'blue' ? 'red' : 'blue')}>
          Change ({accent})
        </Button>
      </Theme>
    </YStack>
  )
}
