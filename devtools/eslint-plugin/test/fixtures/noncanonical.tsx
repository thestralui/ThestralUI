import { styled, View } from 'thestralui'

const Frame = styled(View, {
  backgroundColor: '  red   hover:blue  ',
})

export function NoncanonicalFlatValues(): React.JSX.Element {
  return <Frame bg=" red   dark:blue " p={`  4   sm:6  `} />
}
