import { forwardRef } from 'react'
import {
  View,
  Text,
  XStack,
  YStack,
  styled,
  createStyledContext,
  createStyledHOC,
  withStaticProperties,
  type GetProps,
  type ThestralUIElement,
} from 'thestralui'

const initial = { isError: false, isInvalid: false, isFocused: false }
const flags = createStyledContext(initial)
const Tile = styled(View, {
  context: flags,
  width: 100,
  height: 100,
  bg: 'blue-600',
  minWidth: 0,
  gap: '1',
  paddingVertical: '2',
  paddingHorizontal: '4',
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  outlineWidth: 0,
  borderRadius: '10',
  borderWidth: 5,
  variants: {
    isError: {
      true: {
        borderColor: 'red-600 hover:red-600',
        borderBottomWidth: '0px hover:0px',
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: 0,
      },
    },
    isInvalid: {
      true: { borderColor: 'yellow-600 hover:yellow-600', borderWidth: '5px hover:5px' },
    },
    isFocused: { true: { borderWidth: 10, borderColor: 'green-600' } },
  } as const,
})
const StyledWrapper = createStyledHOC(Tile, (props, ref) => <Tile {...props} ref={ref} />)
const RefWrapper = forwardRef<ThestralUIElement, GetProps<typeof Tile>>((props, ref) => (
  <View>
    <Tile {...props} ref={ref} />
  </View>
))
const StaticWrapper = withStaticProperties(RefWrapper, {})
function PathSamples(props: Partial<typeof initial>) {
  return (
    <XStack>
      <StyledWrapper {...props} />
      <StaticWrapper {...props} />
      <Tile {...props} />
      <RefWrapper {...props} />
    </XStack>
  )
}

export function ComplexVariants() {
  return (
    <YStack gap="4">
      {[
        initial,
        { ...initial, isFocused: true },
        { ...initial, isInvalid: true },
        { ...initial, isError: true },
        { isFocused: true, isInvalid: true, isError: true },
      ].map((state, index) => (
        <YStack key={index} gap="2">
          <Text>
            {Object.entries(state)
              .filter(([, on]) => on)
              .map(([name]) => name)
              .join(', ') || 'Defaults'}
          </Text>
          <flags.Provider {...state}>
            <PathSamples />
          </flags.Provider>
          <PathSamples {...state} />
        </YStack>
      ))}
    </YStack>
  )
}
