import { styled, Text, View } from 'thestralui'

const Frame = styled(View, {
  backgroundColor: 'red unknown:blue',
})

export function InvalidFlatValues(): React.JSX.Element {
  return (
    <>
      <View bg="red hver:blue" />
      <Text fontSize="red-500" />
      <Text color="backgroundHover" />
      <View bg="backgroundActive" />
      <View bg="sm:green red" />
      <View p="4 red" />
      <Frame />
    </>
  )
}
