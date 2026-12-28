import { View as UtilityView } from '@thestralui/tailwind'
import { View, type GetProps } from 'thestralui'

function Swatch(props: GetProps<typeof View> & { testID: string }) {
  return (
    <View
      width={100}
      height={100}
      backgroundColor="background"
      id={props.testID}
      {...props}
    />
  )
}

export function ShorthandVariables() {
  return (
    <View p="4" gap="4">
      <Swatch testID="boxshadow-var" boxShadow="0px 0px 10px shadow-color" />
      <Swatch
        testID="boxshadow-multi"
        boxShadow="0px 0px 5px shadow-color, 0px 0px 15px color"
      />
      <Swatch
        testID="border-var"
        borderStyle="solid"
        borderWidth={2}
        borderColor="color"
      />
      <Swatch testID="boxshadow-plain" boxShadow="0px 0px 10px rgba(0, 0, 0, 0.2)" />
      <UtilityView
        className="size-12 bg-white inset-shadow-sm inset-shadow-[rgba(12_34_56_/_0.123)]"
        testID="boxshadow-tailwind-inset"
      />
    </View>
  )
}
