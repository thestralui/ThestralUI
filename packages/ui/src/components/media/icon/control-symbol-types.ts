import type { ViewProps } from '../../../styling/View'

export interface ControlSymbolProps {
  name: 'left' | 'right' | 'up' | 'down' | 'close' | 'check' | 'more' | 'plus' | 'minus'
  size?: number
  color?: ViewProps['backgroundColor']
}
