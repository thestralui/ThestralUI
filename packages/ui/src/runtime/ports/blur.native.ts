import type { Effects } from '@thestralui/contracts/system-ui/effects'

export let loadBlur: <Host>() =>
  | Pick<Effects<Host>, 'BlurTargetView' | 'BlurView'>
  | undefined

export function bindBlurNative(host: { loadBlur: typeof loadBlur }) {
  ;({ loadBlur } = host)
}
