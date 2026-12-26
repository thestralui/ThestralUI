import { Text, ZStack } from 'thestralui'

const runtimeFont = globalThis.__fixtureFont

export function Beta() {
  return (
    <ZStack data-testid="beta">
      <Text fontFamily={runtimeFont}>beta</Text>
    </ZStack>
  )
}
