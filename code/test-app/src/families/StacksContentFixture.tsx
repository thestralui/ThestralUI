import { ContentContainer, Paragraph, ResponsiveGrid, YStack } from 'thestralui'

export function StacksContentFixture() {
  return (
    <ContentContainer>
      <ResponsiveGrid minColumnWidth={200} gap={16}>
        {['Morning', 'Afternoon', 'Evening'].map((period) => (
          <YStack key={period} padding="3" backgroundColor="background">
            <Paragraph>{period}</Paragraph>
          </YStack>
        ))}
      </ResponsiveGrid>
    </ContentContainer>
  )
}
