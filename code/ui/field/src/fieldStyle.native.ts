import { nativeControlTarget } from '@thestralui/helpers-thestralui'

// Native text hosts do not inherit the foreground from the field container.
export const fieldText = { color: 'color' } as const
export const fieldLabel = {
  ...fieldText,
  ...nativeControlTarget.minimumFrame,
  textAlignVertical: 'center',
} as const
