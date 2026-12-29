import type { Effects } from '../../../../contracts/src/system-ui/effects'

export function loadBlur<Host>():
  | Pick<Effects<Host>, 'BlurTargetView' | 'BlurView'>
  | undefined
