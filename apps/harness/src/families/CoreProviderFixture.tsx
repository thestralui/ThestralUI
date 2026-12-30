import { DirectionProvider, Provider, useDirection } from 'thestralui/hooks'
import { PressBoundary } from 'thestralui/gesture-handler'
import { ControlSymbol } from 'thestralui/unstyled'
import { Paragraph, XStack } from 'thestralui'

function Direction() {
  const dir = useDirection()
  return <Paragraph>{dir}</Paragraph>
}

export function CoreProviderFixture() {
  return (
    <DirectionProvider dir="rtl">
      <PressBoundary>
        <XStack testID="reading-directions">
          <Direction />
          <Provider dir="ltr">
            <ControlSymbol name="plus" />
            <Direction />
          </Provider>
        </XStack>
      </PressBoundary>
    </DirectionProvider>
  )
}
