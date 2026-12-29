'use client'

import type { GetProps } from '../../../styling/types/types'
import { styled } from '../../../styling/styled'

import { SizableText } from './sizable-text'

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
