export function readPlatform(): { platform: 'web'; version: number } {
  return { platform: 'web' as const, version: 0 }
}
