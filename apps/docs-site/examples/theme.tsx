import { Surface, Text, Theme } from 'thestralui'

export const summary =
  'Switch one panel to the dark theme while the surrounding page stays light.'
export const variants =
  'Name selects a theme from your configuration. Nest themes to scope a different palette to a smaller subtree.'
export const accessibility =
  'Use theme tokens for foreground and background together. Keep text readable in each available color scheme.'

export default function Example() {
  return (
    <Theme name="dark">
      <Surface filled outlined rounded p="3">
        <Text>Midnight edition</Text>
      </Surface>
    </Theme>
  )
}
