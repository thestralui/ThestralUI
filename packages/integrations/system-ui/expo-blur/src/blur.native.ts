import type { Effects } from '@thestralui/contracts/system-ui/effects'

// Metro treats an optional require as soft only within the try body.
export function loadBlur<Host>():
  | Pick<Effects<Host>, 'BlurTargetView' | 'BlurView'>
  | undefined {
  try {
    return require('expo-blur')
  } catch {
    return undefined
  }
}
