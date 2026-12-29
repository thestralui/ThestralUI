import { addTheme, updateTheme } from 'thestralui/styling'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Linking } from '../components/fixtureHosts'
import {
  Button,
  Square,
  Text,
  Theme,
  useIsomorphicLayoutEffect,
  type ThemeName,
  YStack,
} from 'thestralui'
import { TEST_IDS } from '../constants/test-ids'

const palette = ['red', 'blue', 'green', 'purple', 'orange'] as const
export function ThemeMutation() {
  const [ready, setReady] = useState(false)
  const cursor = useRef(0)
  const [color, setColor] = useState<(typeof palette)[number]>('red')
  useIsomorphicLayoutEffect(() => {
    addTheme({
      name: 'mutation-test',
      insertCSS: true,
      theme: { background: palette[0] },
    })
    setReady(true)
  }, [])
  const advance = useCallback(() => {
    cursor.current = (cursor.current + 1) % palette.length
    const next = palette[cursor.current]
    updateTheme({ name: 'mutation-test', theme: { background: next } })
    setColor(next)
  }, [])
  useEffect(() => {
    const events = Linking.addEventListener('url', ({ url }) => {
      if (url.includes('theme-mutation-next')) advance()
    })
    return () => events.remove()
  }, [advance])
  if (!ready) return null
  return (
    <YStack gap="3" padding="4">
      <Text testID={TEST_IDS.themeMutationColorText}>{`Expected color: ${color}`}</Text>
      <Theme name={'mutation-test' as ThemeName}>
        <Square size={100} testID={TEST_IDS.themeMutationSquare} bg="background" />
      </Theme>
      <Button testID={TEST_IDS.themeMutationButton} onPress={advance}>
        Change Theme Color
      </Button>
    </YStack>
  )
}
