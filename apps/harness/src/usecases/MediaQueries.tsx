import { breakpoints } from '@thestralui/config/v6-base'
import { useWindowDimensions } from '../components/fixtureHosts'
import { Square, Text, useMedia, XStack, YStack } from 'thestralui'

export function MediaQueries() {
  const media = useMedia()
  const { height } = useWindowDimensions()
  const heightColor =
    height < breakpoints.xs
      ? 'red'
      : height < breakpoints.sm
        ? 'yellow'
        : height < breakpoints.md
          ? 'orange'
          : 'green'
  return (
    <YStack gap="2" padding="2">
      {(['sm', 'md', 'lg'] as const).map((key) => (
        <YStack key={key}>
          <Text
            testID={`media-${key}`}
          >{`${key} (≥${breakpoints[key]}): ${media[key]}`}</Text>
          <Text
            testID={`media-max-${key}`}
          >{`max-${key} (≤${breakpoints[key]}): ${media[`max-${key}`]}`}</Text>
        </YStack>
      ))}
      <Square
        testID="test-mobile-first"
        size={48}
        bg="red sm:yellow md:orange lg:green"
      />
      <Square
        testID="test-desktop-first"
        size={48}
        bg="red max-lg:green max-md:orange max-sm:yellow"
      />
      <Square testID="test-height" size={48} bg={heightColor} />
      <XStack gap="2">
        {(['sm', 'md', 'lg', 'xl'] as const).map((key) => (
          <Square
            key={key}
            size={40}
            bg={`gray ${key}:green`}
            testID={`test-${key}-only`}
          />
        ))}
      </XStack>
    </YStack>
  )
}
