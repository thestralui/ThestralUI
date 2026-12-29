// React Native reports the rendered text, including translations that change after layout.
export function renderedText(event: {
  nativeEvent: { lines: readonly { text: string }[] }
}) {
  return event.nativeEvent.lines
    .map((line) => line.text)
    .join('')
    .trim()
}
