'use client'

import type { GetProps } from '@thestralui/web'
import { styled } from '@thestralui/web'

import { SizableText } from './SizableText'

export const Paragraph = styled(SizableText, {
  displayName: 'Paragraph',
  className: 'tm-paragraph',
  render: 'p',
  userSelect: 'auto',
  color: 'color',
  whiteSpace: 'normal',
  size: true,
})

export type ParagraphProps = GetProps<typeof Paragraph>
