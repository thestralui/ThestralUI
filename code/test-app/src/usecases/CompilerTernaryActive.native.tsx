// @ts-nocheck -- generated compiler fixture
import { useReducer } from 'react'
import { Text, YStack } from 'thestralui'
import { Button } from '../components/Button'
function __ThestralUINativeStyle254() {
  return (
    __ThestralUINativeStyle254._ ??
    (__ThestralUINativeStyle254._ = {
      flexDirection: 'column',
      gap: 12,
      padding: 16,
      flex: 1,
    })
  )
}
__ThestralUINativeStyle254()
const __ThestralUINativeView = require('react-native').View
const __ThestralUIStableView254 = require('@thestralui/core')._withStableStyle(
  __ThestralUINativeView,
  (_theme, _expressions) => [
    __ThestralUINativeStyle254._ ?? __ThestralUINativeStyle254(),
    { backgroundColor: _theme['background']?.get() },
  ],
  true,
  false
)
function __ThestralUINativeStyle346() {
  return __ThestralUINativeStyle346._ ?? (__ThestralUINativeStyle346._ = {})
}
__ThestralUINativeStyle346()
const __ThestralUINativeText = require('react-native').Text
const __ThestralUIStableText346 = require('@thestralui/core')._withStableStyle(
  __ThestralUINativeText,
  (_theme, _expressions) => [
    __ThestralUINativeStyle346._ ?? __ThestralUINativeStyle346(),
    { color: _theme['color']?.get() },
  ],
  true,
  false
)

export function CompilerTernaryActive() {
  const [active, toggle] = useReducer((value: boolean) => !value, false)
  return (
    <__ThestralUIStableView254 testID="compiler-ternary-active-root">
      <__ThestralUIStableText346 testID="active-state-label">
        Active: {active ? 'YES' : 'NO'}
      </__ThestralUIStableText346>
      <Button testID="toggle-active" size="sm" onPress={toggle}>
        Change state
      </Button>
      <YStack
        testID="opt-color-box"
        height={60}
        items="center"
        justify="center"
        backgroundColor={`${active ? 'color-11' : 'color-10'}`}
      >
        <Text
          testID="active-text"
          fontSize="3"
          color={`${active ? 'color-11' : 'color-10'}`}
          fontWeight={active ? '700' : '400'}
        >
          State sample
        </Text>
      </YStack>
      <YStack
        disableOptimization
        testID="noopt-color-box"
        height={60}
        items="center"
        justify="center"
        backgroundColor={`${active ? 'color-11' : 'color-10'}`}
      >
        <Text
          disableOptimization
          testID="active-text-noopt"
          fontSize="3"
          color={`${active ? 'color-11' : 'color-10'}`}
          fontWeight={active ? '700' : '400'}
        >
          State sample
        </Text>
      </YStack>
    </__ThestralUIStableView254>
  )
}
