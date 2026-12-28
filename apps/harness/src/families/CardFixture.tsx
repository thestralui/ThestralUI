import { Button, Card, H3, Image, Paragraph, Theme, XStack } from 'thestralui'
import { TEST_IMAGE_WIDE } from '../usecases/testImage'

export function CardFixture() {
  return (
    <Theme name="level2">
      <XStack flexDirection="max-md:column" gap="3">
        {(['md', 'lg'] as const).map((size, index) => (
          <Card
            key={size}
            testID={'summary-card-' + size}
            size={size}
            width={250}
            height={300}
            borderWidth={1}
            borderColor="border-color"
            transition={index === 0 ? 'bouncy' : undefined}
            scale={index === 0 ? '0.9 hover:0.925 press:0.875' : 1}
          >
            <Card.Header p="4">
              <H3>{index === 0 ? 'Record summary' : 'Review summary'}</H3>
              <Paragraph>{index + 1} entries</Paragraph>
            </Card.Header>
            <Card.Background items="center" justify="center">
              <Image
                src={TEST_IMAGE_WIDE}
                alt="Record chart"
                width={80}
                height={60}
                objectFit="contain"
              />
            </Card.Background>
            <Card.Footer p="4">
              <Button>Inspect entries</Button>
            </Card.Footer>
          </Card>
        ))}
      </XStack>
    </Theme>
  )
}
