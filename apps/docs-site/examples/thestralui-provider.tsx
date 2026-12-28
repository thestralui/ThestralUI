import { getConfig, Surface, Text, ThestralUIProvider } from 'thestralui'

export const summary =
  'Give an embedded preview its own default theme using the app’s initialized configuration.'
export const variants =
  'Set defaultTheme to a configured theme name. Use isSubtreeRoot for a provider embedded in a larger document.'
export const accessibility =
  'Check text and control contrast within each theme. Embedded previews should keep their surrounding document’s theme and reading order.'

export default function Example() {
  return (
    <ThestralUIProvider
      config={getConfig()}
      defaultTheme="dark"
      isSubtreeRoot
      disableInjectCSS
    >
      <Surface filled rounded p="3">
        <Text>Night reading preview</Text>
      </Surface>
    </ThestralUIProvider>
  )
}
