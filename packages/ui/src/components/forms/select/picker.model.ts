import type { WheelOption } from './choice-wheel.model'
export type PickerOption = WheelOption

export function pickerOptions(options: readonly PickerOption[]) {
  const keys = new Set<string>()
  return options.filter((option) => {
    if (!option.value || keys.has(option.value)) {
      if (process.env.NODE_ENV !== 'production')
        throw new Error('Picker options must have unique, nonempty values.')
      return false
    }
    keys.add(option.value)
    return true
  })
}
