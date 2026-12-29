import { Text } from '../../../styling/types/native-view'
import { Theme } from '../../../styling/theme/Theme'
import { ControlSymbol } from '../../media/icon/control-symbol'
import { ButtonFrame } from './index'
import { FallbackButton } from './fallback-button'
import { isGlassEnabled } from '../../surfaces/glass/material'
import type { GlassButtonProps } from '../../surfaces/glass/glass.types'

export const usesUIKitButton = false

// Draw the system control marks that have a portable equivalent. Custom
// fallback children, including an explicitly supplied icon, always win.
const controlSymbols = {
  plus: 'plus',
  minus: 'minus',
  checkmark: 'check',
  xmark: 'close',
  ellipsis: 'more',
  'chevron.left': 'left',
  'chevron.right': 'right',
  'chevron.down': 'down',
  'chevron.up': 'up',
} as const

const symbols: Record<string, string> = {
  bookmark: 'M6 3h12v18l-6-4-6 4Z',
  star: 'M12 2l3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1Z',
  heart: 'M12 21 4 13C-3 5 7 0 12 6c5-6 15-1 8 7Z',
  magnifyingglass: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6',
  pencil: 'M3 21l1-5L17 3l4 4L8 20Zm11-15 4 4',
  'arrow.right': 'M3 12h18m-7-7 7 7-7 7',
  folder: 'M2 5h8l2 3h10v12H2ZM2 10h20',
  'square.and.arrow.up': 'M6 10H3v11h18V10h-3M12 15V2m-5 5 5-5 5 5',
}

function buttonIcon({
  systemImage,
  systemImageColor,
  foregroundColor,
  systemImageSize = 16,
}: GlassButtonProps) {
  if (!systemImage) return
  const color = systemImageColor ?? foregroundColor
  const control = controlSymbols[systemImage as keyof typeof controlSymbols]
  if (control)
    return <ControlSymbol name={control} size={systemImageSize} color={color} />
  const path = symbols[systemImage.replace(/\.fill$/, '')]
  if (path)
    return (
      <Text aria-hidden color={color ?? 'color'} lineHeight={systemImageSize}>
        <svg
          width={systemImageSize}
          height={systemImageSize}
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          fill={systemImage.endsWith('.fill') ? 'currentColor' : 'none'}
        >
          <path d={path} />
        </svg>
      </Text>
    )
}

export function GlassButton(props: GlassButtonProps) {
  const { theme, ...buttonProps } = props
  const button = (
    <FallbackButton
      render={<ButtonFrame disabled={!isGlassEnabled(props)} />}
      {...buttonProps}
    >
      {props.children ?? (!props.title ? buttonIcon(props) : undefined)}
    </FallbackButton>
  )
  return theme ? <Theme name={theme}>{button}</Theme> : button
}
