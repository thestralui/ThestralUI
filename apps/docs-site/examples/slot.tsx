import { Anchor, View } from 'thestralui'

export const summary =
  'Forward a wrapper’s styling to its single child using the public asChild prop.'
export const variants =
  'With asChild, the Slot merges props onto the child element. Without it, View renders its own layout element.'
export const accessibility =
  'Choose a child with the correct native semantics. In this example the Anchor keeps its link behavior and descriptive name.'

export default function Example() {
  return (
    <View asChild p="2" borderWidth={1} borderColor="border-color" rounded="md">
      <Anchor href="https://github.com/thestralui/ThestralUI">
        Browse the ThestralUI source
      </Anchor>
    </View>
  )
}
