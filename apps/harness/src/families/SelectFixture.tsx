import { useState } from 'react'
import { Adapt, Select, Sheet } from 'thestralui'

const options = Array.from({ length: 40 }, (_, i) => 'Record ' + (i + 1))
export function SelectFixture() {
  const [value, setValue] = useState(options[0])
  return (
    <Select value={value} onValueChange={setValue} renderValue={(value) => value}>
      <Select.Trigger id="long-select" width={220} aria-label={value}>
        <Select.Value placeholder="Choose a record" />
        <Select.Icon />
      </Select.Trigger>
      <Adapt platform="native" when={true}>
        <Sheet modal snapPoints={[65]} dismissOnSnapToBottom>
          <Sheet.Overlay />
          <Sheet.Container>
            <Sheet.Background />
            <Sheet.ScrollView>
              <Adapt.Contents />
            </Sheet.ScrollView>
          </Sheet.Container>
        </Sheet>
      </Adapt>
      <Select.Content>
        <Select.Viewport maxHeight={260}>
          <Select.Group>
            <Select.Label>Records</Select.Label>
            {options.map((option) => (
              <Select.Item key={option} value={option}>
                <Select.ItemText>{option}</Select.ItemText>
              </Select.Item>
            ))}
          </Select.Group>
        </Select.Viewport>
      </Select.Content>
    </Select>
  )
}
