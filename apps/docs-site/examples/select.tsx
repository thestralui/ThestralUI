import { Select } from 'thestralui'

export const summary = 'Select a paper size from a short list.'
export const variants =
  'Use multiple to allow more than one value, or native="web" for the browser’s select control.'
export const accessibility =
  'Label the trigger and use ItemText for each option. Arrow keys move through the list, and Escape closes it.'

export default function Example() {
  return (
    <Select defaultValue="A4">
      <Select.Trigger aria-label="Paper size" w={168}>
        <Select.Value placeholder="Choose a size" />
        <Select.Icon />
      </Select.Trigger>
      <Select.Content>
        <Select.Viewport>
          <Select.Group>
            <Select.Label>Paper size</Select.Label>
            {['A4', 'A5', 'Letter'].map((size) => (
              <Select.Item key={size} value={size}>
                <Select.ItemText>{size}</Select.ItemText>
                <Select.ItemIndicator />
              </Select.Item>
            ))}
          </Select.Group>
        </Select.Viewport>
      </Select.Content>
    </Select>
  )
}
