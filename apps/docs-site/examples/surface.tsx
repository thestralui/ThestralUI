import { Surface, Text } from 'thestralui'

export const summary = 'Group a short note inside a themed panel.'
export const variants =
  'Combine filled, outlined, rounded and elevated. Level shifts the background and foreground tokens together.'
export const accessibility =
  'Use a visible heading or label when the panel introduces a section. A surface is a layout container, so its children supply any interactive behavior.'

export default function Example() {
  return (
    <Surface filled outlined rounded level={2} p="3" gap="1">
      <Text fontWeight="600">Reading room hours</Text>
      <Text>Tuesday–Friday · 10 am–6 pm</Text>
    </Surface>
  )
}
