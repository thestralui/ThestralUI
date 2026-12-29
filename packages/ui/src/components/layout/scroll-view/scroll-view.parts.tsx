import type { GetProps } from '../../../styling/types/types'
import type { GetRef } from '../../../styling/types/GetRef'
import { styled } from '../../../styling/styled'
import { WebScrollView } from './web-scroll-view'

export const ScrollView = styled(
  WebScrollView,
  {
    displayName: 'ScrollView',
    scrollEnabled: true,
    flexGrow: 1,
    flexShrink: 1,
  },
  {
    acceptsClassName: true,
    neverFlatten: true,
  }
)

export type ScrollView = GetRef<typeof ScrollView>

export type ScrollViewProps = GetProps<typeof ScrollView>
