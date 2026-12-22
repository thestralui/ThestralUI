import { createStyledHOC, styled, withStaticProperties } from '@thestralui/core'
import { YStack } from '@thestralui/stacks'
import { FallbackGlass } from './sameStyleSurface.native'
import type { GlassComponent, GlassGroupProps, GlassProps } from './types'
import { SameStyle } from './drawnDesign'
const Group = styled(YStack, { displayName: 'GlassGroup' })
const Surface = styled(YStack, { displayName: 'Glass' })
const GlassGroup = createStyledHOC(
  Group,
  ({ spacing: _spacing, ...rest }: GlassGroupProps, ref) => (
    <Group ref={ref as any} {...rest} />
  )
)
export const Glass: GlassComponent = withStaticProperties(
  createStyledHOC(Surface, (props: GlassProps, ref) => (
    <SameStyle>
      <FallbackGlass {...props} ref={ref} />
    </SameStyle>
  )),
  { Group: GlassGroup }
)
