// Only the host knows whether tabs already consume the taskbar or system inset.
// Window-level safe-area tokens alone cannot observe that change.
export function getListener(platform: string) {
  if (platform === 'ios' || platform === 'android') {
    try {
      return (
        require('react-native-safe-area-context') as typeof import('react-native-safe-area-context')
      ).SafeAreaListener
    } catch {
      // Standalone applications can keep the existing safe-area token fallback.
    }
  }
}
