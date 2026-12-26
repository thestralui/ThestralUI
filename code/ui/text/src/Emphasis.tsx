'use client'

import { styled, Text } from '@thestralui/web'

export const Strong = styled(Text, {
  render: 'strong',
  fontWeight: 'bold',
})

export const Span = styled(Text, {
  render: 'span',
})

export const Em = styled(Text, {
  render: 'em',
  fontStyle: 'italic',
})
