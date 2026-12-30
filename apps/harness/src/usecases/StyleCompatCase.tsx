import { Text } from 'thestralui/styling'
import { YStack } from 'thestralui'

function LeadingSamples({ inline }: { inline: boolean }) {
  const base = { disableClassName: inline, fontSize: 20 } as const
  const id = (kind: string) => `leading-${kind}-${inline}`
  return (
    <YStack gap="2">
      <Text {...base} testID={id('ratio')} lineHeight={1.5}>
        Ratio{' '}
        <Text disableClassName={inline} testID={id('child')} fontSize={10}>
          Inherited ratio
        </Text>
      </Text>
      <Text {...base} testID={id('style')} style={{ lineHeight: 1.5 }}>
        Style object
      </Text>
      <Text {...base} testID={id('font')} fontFamily="body" lineHeight="base">
        Body token
      </Text>
      <Text {...base} testID={id('large')} lineHeight={24}>
        Unitless length
      </Text>
      <Text {...base} testID={id('pixels')} lineHeight="24px">
        Pixel length
      </Text>
    </YStack>
  )
}

export function StyleCompatCase() {
  return (
    <YStack width={240} p="3" gap="3">
      <YStack
        width={120}
        height={80}
        testID="style-compat-flex-parent"
        borderWidth={1}
        borderColor="border-color"
      >
        <YStack flex={1} minH={20} testID="style-compat-flex-child" />
      </YStack>
      <LeadingSamples inline={false} />
      <LeadingSamples inline />
    </YStack>
  )
}
