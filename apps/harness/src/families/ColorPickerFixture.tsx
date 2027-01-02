import { useState } from 'react'
import { Field, isWeb, Text, YStack } from 'thestralui'
import { ColorPicker } from 'thestralui/color-picker'
import { ColorPicker as DrawnColorPicker } from 'thestralui/color-picker/same-style'

export function ColorPickerFixture() {
  const [accent, setAccent] = useState('#175f82')
  const [changes, setChanges] = useState(0)
  const [highlight, setHighlight] = useState('#e9b349')
  return (
    <YStack gap={20}>
      <Field name="accent" gap={8}>
        <Field.Label>Accent</Field.Label>
        <DrawnColorPicker
          label="Accent"
          testID="accent"
          value={accent}
          onValueChange={(next) => {
            setAccent(next)
            setChanges((count) => count + 1)
          }}
        />
        <Text testID="accent-edits">{`Changes: ${changes}`}</Text>
      </Field>
      <Field name="highlight" gap={8}>
        <Field.Label>Highlight</Field.Label>
        <ColorPicker
          native
          androidFitContent
          label="Highlight"
          testID="highlight"
          value={highlight}
          onValueChange={setHighlight}
        />
        <Text
          testID="highlight-value"
          direction="ltr"
          unicodeBidi={isWeb ? 'isolate' : undefined}
        >
          {highlight}
        </Text>
      </Field>
    </YStack>
  )
}
