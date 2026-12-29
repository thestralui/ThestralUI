import { createStyledHOC } from '../../../styling/createStyledHOC'
import { styled } from '../../../styling/styled'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { YStack } from '../../layout/stack'
import { FallbackGlass } from './same-style-surface.native'
import type { GlassComponent, GlassGroupProps, GlassProps } from './glass.types'
import { SameStyle } from '../../../behaviors/control-mode/drawnDesign'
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
