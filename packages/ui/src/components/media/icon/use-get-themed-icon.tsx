'use client'

import { getIcon } from './get-icon'
import type { ColorProp } from './use-current-color'
import { useCurrentColor } from './use-current-color'

export const useGetThemedIcon = (props: { color: ColorProp; size?: number }) => {
  const color = useCurrentColor(props.color)
  return (el: any) => {
    return getIcon(el, {
      ...props,
      color,
    })
  }
}
