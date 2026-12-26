import { useState } from 'react'
import { StyleSheet, View as NativeView } from '../components/fixtureHosts'
import { Button, Text, View, XStack, YStack, styled } from 'thestralui'
import { TimedRender } from '../components/TimedRender'

const cell = {
  width: 20,
  paddingTop: 5,
  paddingBottom: 5,
  backgroundColor: 'red',
} as const
const nativeStyles = StyleSheet.create({ cell })
const StyledCell = styled(View, cell)
const samples = Array.from({ length: 1000 }, (_, index) => index)

function MountSample({ native }: { native: boolean }) {
  const [run, setRun] = useState(0)
  return (
    <YStack>
      <Text>{native ? 'rn' : 'thestralui'}</Text>
      <Text>run: {run}</Text>
      <Button onPress={() => setRun(run + 1)}>Go</Button>
      <TimedRender key={run}>
        <XStack>
          {samples.map((id) =>
            native ? (
              <NativeView key={id} style={nativeStyles.cell} />
            ) : (
              <StyledCell key={id} />
            )
          )}
        </XStack>
      </TimedRender>
    </YStack>
  )
}

export function Benchmark() {
  return (
    <YStack>
      <View width={100} height={100} backgroundColor="red" />
      <MountSample native />
      <MountSample native={false} />
    </YStack>
  )
}
