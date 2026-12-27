// Android exposes passive text to TalkBack without making it a keyboard stop.
export const passiveAndroidCaption = {
  accessible: false,
  focusable: false,
  importantForAccessibility: 'yes',
  screenReaderFocusable: true,
} as const
