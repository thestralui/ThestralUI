export async function loadInput() {
  try {
    // Metro treats a direct require inside try as an optional dependency.
    const peer: typeof import('react-native-enriched-html') = require('react-native-enriched-html')
    return peer.EnrichedTextInput
  } catch (cause) {
    throw new Error(
      'RichTextEditor requires react-native-enriched-html. Install react-native-enriched-html@1.3.1 and rebuild your app.',
      { cause }
    )
  }
}
