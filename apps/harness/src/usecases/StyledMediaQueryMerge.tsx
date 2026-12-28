import { XStack, YStack, styled } from 'thestralui'

const WideSample = styled(XStack, {
  background: 'sm:red',
  width: 'sm:100px',
  height: 'sm:100px',
  mx: 'sm:100px',
  pt: 'sm:100px',
})
const StateSample = styled(XStack, {
  width: 100,
  height: 40,
  background: 'hover:yellow press:orange',
  scale: 'hover:1.1 press:0.9',
})

export function StyledMediaQueryMerge() {
  return (
    <YStack gap="2" padding="3">
      {(['sm:blue', 'sm:purple', 'sm:blue'] as const).map((value, i) => (
        <WideSample key={i} id={`test${i + 1}`} background={value} />
      ))}
      <StateSample id="test4" background="hover:cyan press:magenta" />
      <XStack id="test5" height={24} background="sm:brown" pt="sm:50px" mx="sm:50px" />
    </YStack>
  )
}
