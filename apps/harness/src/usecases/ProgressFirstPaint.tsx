import { useEffect, useState } from 'react'
import { Button, Progress, YStack } from 'thestralui'

export function ProgressFirstPaint() {
  const [value, setValue] = useState(60)
  const [phase, setPhase] = useState('mounted')
  useEffect(() => {
    const activation = setTimeout(() => setPhase('active'), 300)
    return () => clearTimeout(activation)
  }, [])
  return (
    <YStack width={300} padding="4" gap="2" data-phase={phase}>
      <Progress
        testID="progress"
        aria-label="Upload progress"
        theme="level3"
        value={value}
      >
        <Progress.Indicator
          testID="progress-indicator"
          bg="color"
          transition={{
            preset: 'quicker',
            transform: { preset: 'quicker', spring: { overshootClamping: true } },
          }}
        />
      </Progress>
      <Button testID="progress-set-90" onPress={() => setValue(90)}>
        Advance to 90 percent
      </Button>
    </YStack>
  )
}
