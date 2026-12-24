export function readPlatform(): { platform: 'web'; version: number; isPad?: never } {
  return { platform: 'web' as const, version: 0 }
}
