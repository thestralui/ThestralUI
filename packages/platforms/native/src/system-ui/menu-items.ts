// Material accepts a JSON string. UIKit receives the original item records.
export function encodeMenuItems<T extends readonly object[]>(
  platform: string,
  items: T
): T | string {
  return platform === 'android' ? JSON.stringify(items) : items
}
