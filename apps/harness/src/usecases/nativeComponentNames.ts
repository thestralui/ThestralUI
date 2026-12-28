export const componentExamples = [
  'Progress',
  'ProgressIndeterminate',
  'ProgressTint',
  'DrawnProgress',
  'Accordion',
  'Collapsible',
  'ListItem',
  'Separator',
  'SeparatorVertical',
  'Card',
  'CardOutlined',
  'CardElevated',
  'Checkbox',
  'CheckboxMixed',
  'RadioGroup',
  'Tooltip',
  'Tabs',
  'Input',
] as const
export type ComponentExample = (typeof componentExamples)[number]

export function cardWidth(name: ComponentExample) {
  return name === 'ProgressTint' || !name.includes('Progress') ? 160 : 120
}
