import type { ComponentType } from 'react'
import type { MenuItem } from './menu.model'
import type { GlassButtonProps } from '../../surfaces/glass/glass.types'

type ButtonProps = Omit<GlassButtonProps, 'menu' | 'menuTrigger' | 'menuSelection'>
export type PullDownButtonProps = Omit<ButtonProps, 'items'> & {
  items: readonly MenuItem[]
}
export type PopUpOption = {
  value: string
  title: string
  systemImage?: string
  disabled?: boolean
}
export type PopUpButtonProps = ButtonProps & {
  value: string
  options: readonly PopUpOption[]
  onValueChange: (value: string) => void
}
export function createMenuButtons(
  GlassButton: ComponentType<GlassButtonProps>,
  usesUIKitButton: boolean
) {
  function PullDownButton({ items, ...props }: PullDownButtonProps) {
    return <GlassButton {...props} menu={items} />
  }

  function PopUpButton({ value, options, onValueChange, ...props }: PopUpButtonProps) {
    const choice = options.find((option) => option.value === value)
    const items = options.map(
      (option): MenuItem => ({
        id: option.value,
        title: option.title,
        disabled: option.disabled,
        systemImage: option.systemImage,
        state: option.value === value ? 'on' : 'off',
        onPress: () => onValueChange(option.value),
      })
    )
    return (
      <GlassButton
        {...props}
        title={choice?.title ?? props.title}
        systemImage={
          usesUIKitButton ? props.systemImage : (choice?.systemImage ?? props.systemImage)
        }
        menu={items}
        menuSelection={choice ? 'single' : undefined}
      />
    )
  }

  return { PullDownButton, PopUpButton }
}
