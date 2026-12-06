import { Button, createStyledContext, styled, Text, View, YStack } from 'thestralui'

const Detail = styled(Text, {
  fontSize: 20,
  variants: { inherit: { false: { fontSize: 15 } } } as const,
  defaultVariants: { inherit: false },
})
const Large = styled(Detail, { fontSize: 30 })
const Largest = styled(Detail, {
  fontSize: 30,
  variants: { large: { true: { fontSize: 40 } } } as const,
  defaultVariants: { large: true },
})
const context = createStyledContext({ highlight: false })
const Frame = styled(View, {
  context,
  backgroundColor: 'gray',
  variants: { highlight: { true: { backgroundColor: '#c40000' } } } as const,
})
const Linked = styled(Frame, {
  variants: { selected: { true: { highlight: true } } } as const,
})
const Label = styled(Text, {
  context,
  color: 'black',
  variants: { highlight: { true: { color: 'white' } } } as const,
})

export function VariantsOrder() {
  return (
    <YStack gap="2">
      <Button testID="button">
        <Text testID="text1">Default</Text>
        <Detail testID="text2">Variant</Detail>
        <Large testID="text3">Override</Large>
        <Largest testID="text4">Child variant</Largest>
      </Button>
      <Frame highlight testID="frame-test-direct">
        <Label testID="text-test-direct">Direct</Label>
      </Frame>
      <Linked selected testID="frame-test2-chained">
        <Label testID="text-test2-chained">Chained</Label>
      </Linked>
    </YStack>
  )
}
