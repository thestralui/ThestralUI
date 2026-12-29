'use client'

import type { GetProps } from '../../../styling/types/types'
import { styled } from '../../../styling/styled'

import { Paragraph } from './paragraph'

export const Heading = styled(Paragraph, {
  render: 'span',
  displayName: 'Heading',
  role: 'heading',
  fontFamily: 'heading',
  margin: 0,
  size: '8',
})

export type HeadingProps = GetProps<typeof Heading>

// Keep the environment read inside the factory so an unused heading can
// be removed together with its variants and default props.
function createHeading(
  level: 1 | 2 | 3 | 4 | 5 | 6,
  size: '5' | '6' | '7' | '8' | '9' | '10'
) {
  return styled(Heading, {
    displayName: `H${level}`,
    render: `h${level}` as const,
    variants: {
      unstyled: { false: { size } },
    } as const,
    defaultVariants: {
      unstyled: process.env.THESTRALUI_HEADLESS === '1',
    },
  })
}

export const H1 = /* @__PURE__ */ createHeading(1, '10')
export const H2 = /* @__PURE__ */ createHeading(2, '9')
export const H3 = /* @__PURE__ */ createHeading(3, '8')
export const H4 = /* @__PURE__ */ createHeading(4, '7')
export const H5 = /* @__PURE__ */ createHeading(5, '6')
export const H6 = /* @__PURE__ */ createHeading(6, '5')
