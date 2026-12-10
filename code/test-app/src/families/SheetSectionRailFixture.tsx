import { Button, Paragraph, SheetSectionRail, YStack } from 'thestralui'

const sections = [
  { id: 'morning', label: 'Morning' },
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'evening', label: 'Evening' },
]

export function SheetSectionRailFixture() {
  return (
    <YStack height={320}>
      <SheetSectionRail
        sections={sections}
        navigationLabel="Times of day"
        contentLabel="Schedule"
        railWidth={120}
        renderItem={(section, selected, select) => (
          <Button accessibilityState={{ selected }} onPress={select}>
            {section.label}
          </Button>
        )}
        renderSection={(section) => (
          <Paragraph minHeight={160}>{section.label}</Paragraph>
        )}
      />
    </YStack>
  )
}
