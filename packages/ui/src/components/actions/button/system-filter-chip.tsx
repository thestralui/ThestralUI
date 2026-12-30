import { getTokenValue } from '../../../styling/config'
import { type Token } from '../../../styling/types/types'
import { GlassButton } from './glass-button'
import type { GlassButtonProps } from '../../surfaces/glass/glass.types'

export type SystemFilterChipProps = Omit<GlassButtonProps, 'native'> & {
  title: string
  /** Place a disclosure after the label, retaining an optional leading symbol. */
  disclosure?: boolean
}

/** A compact filled capsule with the standard button hit target and native menu support. */
export function SystemFilterChip({
  disclosure,
  systemImage,
  compactHeight,
  ...props
}: SystemFilterChipProps) {
  const height = Number(getTokenValue('8' as Token, 'space'))
  return (
    <GlassButton
      filled
      shape="capsule"
      typographyRole="footnote"
      compactHeight={compactHeight ?? (height > 0 ? height : undefined)}
      paddingHorizontal={'3' as Token}
      borderWidth={1}
      borderColor="border-color"
      borderStyle="solid"
      tint="background-hover"
      surface="background-hover"
      foregroundColor="color"
      {...props}
      leadingSystemImage={disclosure ? systemImage : undefined}
      systemImage={disclosure ? 'chevron.down' : systemImage}
      imagePlacement={disclosure ? 'trailing' : 'leading'}
    />
  )
}
