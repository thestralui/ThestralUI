// Alert, toast and field send messages to the native screen reader.
export interface Announcements {
  announceForAccessibility(message: string): void
  announceForAccessibilityWithOptions(message: string, options: { queue: boolean }): void
}
