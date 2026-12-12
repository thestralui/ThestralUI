import { ButtonFrame } from '@thestralui/button'
import { FallbackButton } from './FallbackButton'
import { isGlassEnabled } from './material'
import type { GlassButtonProps } from './types'

export function GlassButton(props: GlassButtonProps) {
  return (
    <FallbackButton
      render={<ButtonFrame disabled={!isGlassEnabled(props)} />}
      {...props}
    />
  )
}
