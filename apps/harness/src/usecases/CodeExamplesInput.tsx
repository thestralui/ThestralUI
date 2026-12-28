import { H3, View } from 'thestralui'

export const CodeExamplesInput = ({ big = false }: { big?: boolean }) => (
  <View px="2 sm:6" width={550}>
    <H3 fontSize={big ? '8' : '4'}>Entry details</H3>
  </View>
)
