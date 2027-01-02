export async function loadInput() {
  try {
    return (await import('react-native-enriched-html')).EnrichedTextInput
  } catch (cause) {
    throw new Error(
      'RichTextEditor requires react-native-enriched-html. Install react-native-enriched-html@1.3.1 in your app.',
      { cause }
    )
  }
}
