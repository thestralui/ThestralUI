import { expectTypeOf } from 'vitest'
import type { CompiledStyle } from './standalone'
import { style } from './standalone'
import { html } from './standaloneHtml'

// Keep the standalone DOM entry isolated from regular style props and the
// Tailwind frontend. The compiler owns the shape of the style handle.

declare const props: <T>(value: T) => void
declare const active: boolean

// the example from the design record, verbatim
const root = style({
  display: 'flex',
  padding: 16,
  backgroundColor: 'surface hover:surface-hover',
})
const heading = style({ color: 'color', fontSize: 24 })
style({ fontSize: 20, lineHeight: 1.5 })
style({ lineHeight: '24px' })
style({ lineHeight: '1.5' })

// css property checking happens here, once, and not on every jsx tag
type Definition = Parameters<typeof style>[0]
expectTypeOf<Definition>().not.toHaveProperty('notAStyleProperty')
expectTypeOf<true>().not.toExtend<Definition['padding']>()

expectTypeOf(root).not.toHaveProperty('backgroundColor')
expectTypeOf<{ color: 'red' }>().not.toExtend<CompiledStyle>()

// a tag takes one handle, or a list where some are switched off
props<Parameters<typeof html.div>[0]>({ style: root })
props<Parameters<typeof html.div>[0]>({ style: [root, active && heading] })
props<Parameters<typeof html.div>[0]>({ style: [root, null, undefined] })

// element-specific props still apply, exactly as in the regular namespace
props<Parameters<typeof html.a>[0]>({
  href: 'https://github.com/roopism/thestralUI',
  style: root,
})
type Div = Parameters<typeof html.div>[0]
type Break = Parameters<typeof html.br>[0]
expectTypeOf<Div>().not.toHaveProperty('href')
expectTypeOf<'text'>().not.toExtend<Break['children']>()
expectTypeOf<Div>().not.toHaveProperty('onKeyDownCapture')

// Keep style properties, shorthands, state programs and className off the tag.
expectTypeOf<Div>().not.toHaveProperty('backgroundColor')
expectTypeOf<Div>().not.toHaveProperty('bg')
expectTypeOf<Div>().not.toHaveProperty('opacity')
expectTypeOf<Div>().not.toHaveProperty('className')
