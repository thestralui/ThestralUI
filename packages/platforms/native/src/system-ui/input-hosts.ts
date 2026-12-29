import type { ComponentType } from 'react'
type InputControl =
  | 'Select'
  | 'Slider'
  | 'SliderRange'
  | 'ToggleGroup'
  | 'ToggleGroupMultiple'
  | 'SystemToggle'
  | 'Checkbox'
  | 'RadioGroup'
export function createInputHosts<Props extends object>(
  nativeControlView: (name: InputControl) => ComponentType<Props>
) {
  return {
    Select: nativeControlView('Select'),
    Slider: nativeControlView('Slider'),
    SliderRange: nativeControlView('SliderRange'),
    ToggleGroup: nativeControlView('ToggleGroup'),
    ToggleGroupMultiple: nativeControlView('ToggleGroupMultiple'),
    Switch: nativeControlView('SystemToggle'),
    Checkbox: nativeControlView('Checkbox'),
    RadioGroup: nativeControlView('RadioGroup'),
  }
}

export function inputKind(
  component: keyof ReturnType<typeof createInputHosts>,
  android: boolean
) {
  return {
    Select: android ? 'picker' : 'menu',
    Slider: 'slider',
    SliderRange: 'range',
    ToggleGroup: 'segments',
    ToggleGroupMultiple: 'multiSegments',
    Switch: 'toggle',
    Checkbox: 'checkbox',
    RadioGroup: android ? 'radio' : 'inline',
  }[component]
}
