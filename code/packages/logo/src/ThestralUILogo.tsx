import { logoArtwork } from './artwork'
import type { ComponentProps } from 'react'
import type { JSX } from 'react/jsx-runtime'
import { XStack, YStack } from '@thestralui/stacks'
import { LogoIcon } from './LogoIcon'
import { LogoWords } from './LogoWords'

type LogoProps = {
  showWords?: boolean
  downscale?: number
  animated?: boolean
  color?: string
} & ComponentProps<typeof XStack>

export const ThestralUILogo = ({
  showWords,
  downscale,
  animated,
  color,
  ref,
  ...props
}: LogoProps): JSX.Element => {
  return (
    <XStack
      render="span"
      ref={ref}
      alignItems="center"
      justifyContent="center"
      gap="5"
      {...props}
    >
      <LogoIcon downscale={(downscale ?? 1) * (showWords ? 2 : 1.5)} color={color} />
      {showWords && (
        <YStack render="span" marginBottom={logoArtwork.wordmarkMargin}>
          <LogoWords animated={animated} downscale={downscale ?? 2} />
        </YStack>
      )}
    </XStack>
  )
}
