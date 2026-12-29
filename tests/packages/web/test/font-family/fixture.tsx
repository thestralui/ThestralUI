import type { ComponentProps } from 'react'
import { expectTypeOf } from 'vitest'
import { createThestralUI, Text, styled } from 'thestralui/styling'

const config = createThestralUI({
  shorthands: {},
  fonts: {
    body: { family: 'Body', size: { 1: 16 } },
    display: { family: 'Display', size: { 1: 24 } },
    serif: { family: 'Brand Serif', size: { 1: 16 } },
  },
  settings: {
    allowedStyleValues: 'somewhat-strict-web',
  },
})

declare module 'thestralui/styling' {
  interface ThestralUICustomConfig extends typeofConfig {}
}
type typeofConfig = typeof config

export const valid = <Text fontFamily="display" />
export const configuredGeneric = <Text fontFamily="serif" />
export const validStyled = styled(Text, { fontFamily: 'body' })

type Font = ComponentProps<typeof Text>['fontFamily']
expectTypeOf<'missing-font'>().not.toExtend<Font>()
expectTypeOf<'fantasy'>().not.toExtend<Font>()
expectTypeOf<'cursive'>().not.toExtend<Font>()

type Defaults = NonNullable<Parameters<typeof styled<typeof Text, {}, {}>>[1]>
expectTypeOf<'math'>().not.toExtend<Defaults['fontFamily']>()
