import { memo, useState, type ReactNode } from 'react'
import { Button, Card, Square, Text, Theme, YStack } from 'thestralui'
import { TEST_IDS } from '../constants/test-ids'

const palette = [
  'yellow',
  'blue',
  'orange',
  'green',
  'purple',
  'pink',
  'red',
  'gray',
] as const
const Samples = memo(function Samples({ level }: { level: number }) {
  return (
    <>
      <Square size={24} id={`${TEST_IDS.staticSquare}-${level}`} bg="color-10" />
      <Square
        size={24}
        id={`${TEST_IDS.dynamicSquare}-${level}`}
        bg="color-10"
        transition={{ preset: 'bouncy', properties: 'backgroundColor' }}
      />
      <Button>Inherit palette</Button>
      <Theme name="accent">
        <Button>Accent palette</Button>
      </Theme>
    </>
  )
})

export function Inner({ level, children }: { level: number; children?: ReactNode }) {
  const [position, setPosition] = useState(0)
  const name = palette[position]
  return (
    <YStack padding="3" gap="2">
      <Text id={`${TEST_IDS.themeInfo}-${level}`}>{JSON.stringify({ theme: name })}</Text>
      <Button
        id={`${TEST_IDS.changeThemeButton}-${level}`}
        onPress={() => setPosition((index) => (index + 1) % palette.length)}
      >
        Next palette
      </Button>
      <Theme name={name}>
        <Samples level={level} />
        {children}
      </Theme>
    </YStack>
  )
}

export function ThemeChange() {
  return (
    <Inner level={0}>
      <Inner level={1}>
        <Card width={96} height={96} />
      </Inner>
    </Inner>
  )
}
