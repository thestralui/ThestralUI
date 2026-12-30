import { useState } from 'react'
import { ToggleGroup as PackageToggleGroup } from '@thestralui/ui/components/actions/toggle-group/index'
import { ToggleGroup as UiToggleGroup } from 'thestralui/unstyled'
import { Text, YStack } from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  { label: 'Package', ToggleGroup: PackageToggleGroup },
  { label: 'UI', ToggleGroup: UiToggleGroup },
]

export function ToggleGroupDemoFixture() {
  const [alignment, setAlignment] = useState('left')
  return (
    <DemoVariants title="Paragraph alignment" variants={variants}>
      {({ ToggleGroup }) => (
        <YStack gap="3">
          <ToggleGroup
            type="single"
            disableDeactivation
            value={alignment}
            onValueChange={setAlignment}
            flexDirection="row"
            gap="2"
            aria-label="Text alignment"
          >
            {(['left', 'center', 'right'] as const).map((position) => (
              <ToggleGroup.Item
                key={position}
                value={position}
                aria-label={position}
                bg={alignment === position ? 'color-5' : 'color-2'}
                p="3"
              >
                <Text>{position}</Text>
              </ToggleGroup.Item>
            ))}
          </ToggleGroup>
          <Text
            textAlign={
              alignment === 'left' || alignment === 'right' ? alignment : 'center'
            }
          >
            A handwritten note
          </Text>
        </YStack>
      )}
    </DemoVariants>
  )
}
