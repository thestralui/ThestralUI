import type { AnimationDriver } from '@thestralui/ui/styling/types/types'

const noAnimationDriver = (method: string): any => {
  if (process.env.NODE_ENV !== 'production') {
    console.warn(
      `No animation driver configured. To use ${method}, you must pass \`animations\` to createThestralUI. See: https://github.com/roopism/thestralUI`
    )
  }
}

const createEmptyAnimationDriver = (): AnimationDriver => ({
  inputStyle: 'css',
  outputStyle: 'css',
  isStub: true,
  animations: {},
  useAnimations: () => noAnimationDriver('animations'),
  usePresence: () => noAnimationDriver('usePresence'),
  ResetPresence: () => noAnimationDriver('ResetPresence'),
})

export const defaultAnimationDriver = createEmptyAnimationDriver()
