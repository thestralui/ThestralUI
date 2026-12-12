import type { GetProps, GetRef } from '@thestralui/web'
import { styled } from '@thestralui/web'
import { WebScrollView } from './WebScrollView'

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
