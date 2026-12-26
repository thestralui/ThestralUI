import { logoArtwork } from './artwork'
import { YStack } from '@thestralui/stacks'
import { ThestralUIIconSvg } from './ThestralUILogoSvg'
import type { JSX } from 'react/jsx-runtime'

export const LogoIcon = ({
  downscale = 2,
  color,
}: {
  downscale?: number
  color?: string
}): JSX.Element => {
  return (
    <YStack
      render="span"
      className="unselectable"
      alignSelf="center"
      marginVertical={logoArtwork.iconMargin}
      opacity="press:0.7"
      scaleX="press:-1"
    >
      <ThestralUIIconSvg
        className="thestralui-icon"
        width={logoArtwork.iconWidth / logoArtwork.scale / downscale}
        height={logoArtwork.iconHeight / logoArtwork.scale / downscale}
        color={color}
      />
    </YStack>
  )
}
