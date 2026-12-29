import { styled, View } from 'thestralui'

const Card = styled(View, {
  bg: 'hver:blue',
})

export const Screen = (): React.JSX.Element => (
  <>
    <Card bg="blue/150" />
    <View padding="4 sm:blue" />
    <View bg="blue sm:surface" />
  </>
)
