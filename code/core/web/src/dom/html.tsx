// Generated from packages/core/src/html and devtools/compiler/html.
// Run `bun run generate:html` in @thestralui/dom after changing a table.
// Do not edit by hand.

'use client'

import type {
  StrictDOMAnchorProps,
  StrictDOMButtonProps,
  StrictDOMImageProps,
  StrictDOMInputProps,
  StrictDOMLabelProps,
  StrictDOMListItemProps,
  StrictDOMOptionGroupProps,
  StrictDOMOptionProps,
  StrictDOMProps,
  StrictDOMSelectProps,
  StrictDOMTextAreaProps,
  StrictDOMVoidProps,
} from '@thestralui/dom'

import { createComponent } from '../createComponent'
import type {
  StackNonStyleProps,
  StaticConfig,
  ThestralUIElement,
  ThestralUITextElement,
  TextNonStyleProps,
  WithThemeAndShorthands,
} from '../types'
import { htmlTemplates } from './htmlHosts'
import { htmlStaticConfig, htmlTextStaticConfig } from './htmlStaticConfig'
import type { ThestralUIStyleProps } from './styleTypes'

const htmlTypography = {
  codeFamily: 'monospace',
  surroundingSize: '1em',
  headingSize: '1.5rem',
} as const

/** regular ThestralUI non-style props win when the strict DOM contract names the same prop */
type MergeHTMLProps<DOMProps, ThestralUIProps, ThestralUINonStyleProps> = Omit<
  DOMProps,
  keyof ThestralUINonStyleProps
> &
  ThestralUIProps

/**
 * The html.* style surface: the web contract from `./styleTypes` (not the
 * react-native-typed `StackStyleBase` / `TextStylePropsBase`) with theme
 * values, shorthands and clause forms, over the regular ThestralUI non-style
 * props per backing kind.
 */
type HtmlStyle = WithThemeAndShorthands<ThestralUIStyleProps>
type HtmlTextProps = TextNonStyleProps & HtmlStyle
type HtmlViewProps = StackNonStyleProps & HtmlStyle

/**
 * The semantic elements of the ThestralUI DOM contract.
 *
 * On web each one is an ordinary ThestralUI component that renders the literal
 * tag, so it takes the web style props as well as the strict DOM props for
 * that element. The element defaults below are the semantic ones, applied
 * as atomic defaults so author styles still win over them; undoing the
 * browser's own stylesheet is the zero-specificity `:where(.is_DOM)` reset
 * instead, so page CSS still reaches these hosts. `compatibility.ts` in
 * `@thestralui/dom` records where the defaults differ from React Strict DOM
 * and why.
 */
function createTagFactory<Props extends object, Ref extends ThestralUIElement, NonStyle>(
  base: StaticConfig
) {
  return function createTag<DOMProps>(
    name: string,
    options?: Pick<StaticConfig, 'isInput' | 'defaultProps'>,
    component = name
  ) {
    return createComponent<
      MergeHTMLProps<DOMProps, Props, NonStyle>,
      Ref,
      MergeHTMLProps<DOMProps, NonStyle, NonStyle>,
      ThestralUIStyleProps
    >({
      ...base,
      // The web renderer accepts a literal HTML tag as the host component.
      Component: component as unknown as StaticConfig['Component'],
      displayName: name,
      ...options,
    })
  }
}

const textTag = createTagFactory<HtmlTextProps, ThestralUITextElement, TextNonStyleProps>(
  htmlTextStaticConfig
)
const viewTag = createTagFactory<HtmlViewProps, ThestralUIElement, StackNonStyleProps>(
  htmlStaticConfig
)

export const html = {
  a: textTag<StrictDOMAnchorProps>('a'),
  article: viewTag<StrictDOMProps>('article'),
  aside: viewTag<StrictDOMProps>('aside'),
  b: textTag<StrictDOMProps>('b', { defaultProps: { fontWeight: 'bold' } }),
  bdi: textTag<StrictDOMProps>('bdi'),
  bdo: textTag<StrictDOMProps>('bdo'),
  blockquote: viewTag<StrictDOMProps>('blockquote'),
  br: textTag<StrictDOMVoidProps>('br'),
  button: viewTag<StrictDOMButtonProps>('button', { defaultProps: { borderWidth: 1 } }),
  code: textTag<StrictDOMProps>(
    'code',
    {
      defaultProps: {
        fontFamily: htmlTypography.codeFamily,
        fontSize: htmlTypography.surroundingSize,
      },
    },
    htmlTemplates.code.type
  ),
  del: textTag<StrictDOMProps>('del', {
    defaultProps: { textDecorationLine: 'line-through' },
  }),
  div: viewTag<StrictDOMProps>('div', undefined, htmlTemplates.div.type),
  em: textTag<StrictDOMProps>('em', { defaultProps: { fontStyle: 'italic' } }),
  fieldset: viewTag<StrictDOMProps>('fieldset'),
  footer: viewTag<StrictDOMProps>('footer'),
  form: viewTag<StrictDOMProps>('form'),
  h1: textTag<StrictDOMProps>('h1', {
    defaultProps: { fontSize: htmlTypography.headingSize, fontWeight: 'bold' },
  }),
  h2: textTag<StrictDOMProps>('h2', {
    defaultProps: { fontSize: htmlTypography.headingSize, fontWeight: 'bold' },
  }),
  h3: textTag<StrictDOMProps>('h3', {
    defaultProps: { fontSize: htmlTypography.headingSize, fontWeight: 'bold' },
  }),
  h4: textTag<StrictDOMProps>('h4', {
    defaultProps: { fontSize: htmlTypography.headingSize, fontWeight: 'bold' },
  }),
  h5: textTag<StrictDOMProps>('h5', {
    defaultProps: { fontSize: htmlTypography.headingSize, fontWeight: 'bold' },
  }),
  h6: textTag<StrictDOMProps>('h6', {
    defaultProps: { fontSize: htmlTypography.headingSize, fontWeight: 'bold' },
  }),
  header: viewTag<StrictDOMProps>('header'),
  hr: viewTag<StrictDOMVoidProps>('hr', {
    defaultProps: {
      backgroundColor: 'black',
      height: 1,
      borderStyle: 'none',
      borderWidth: 0,
      boxSizing: 'border-box',
    },
  }),
  i: textTag<StrictDOMProps>('i', { defaultProps: { fontStyle: 'italic' } }),
  img: viewTag<StrictDOMImageProps>('img', {
    defaultProps: { objectFit: 'fill', height: 'auto', maxWidth: '100%' },
  }),
  input: textTag<StrictDOMInputProps>('input', {
    isInput: true,
    defaultProps: { borderWidth: 1 },
  }),
  ins: textTag<StrictDOMProps>('ins', {
    defaultProps: { textDecorationLine: 'underline' },
  }),
  kbd: textTag<StrictDOMProps>('kbd', {
    defaultProps: {
      fontFamily: htmlTypography.codeFamily,
      fontSize: htmlTypography.surroundingSize,
    },
  }),
  label: textTag<StrictDOMLabelProps>('label'),
  li: viewTag<StrictDOMListItemProps>('li'),
  main: viewTag<StrictDOMProps>('main'),
  mark: textTag<StrictDOMProps>('mark', {
    defaultProps: { backgroundColor: 'yellow', color: 'black' },
  }),
  nav: viewTag<StrictDOMProps>('nav'),
  ol: viewTag<StrictDOMProps>('ol'),
  optgroup: viewTag<StrictDOMOptionGroupProps>('optgroup'),
  option: textTag<StrictDOMOptionProps>('option'),
  p: textTag<StrictDOMProps>('p'),
  pre: textTag<StrictDOMProps>('pre', {
    defaultProps: {
      fontFamily: htmlTypography.codeFamily,
      fontSize: htmlTypography.surroundingSize,
      overflow: 'auto',
    },
  }),
  s: textTag<StrictDOMProps>('s', {
    defaultProps: { textDecorationLine: 'line-through' },
  }),
  section: viewTag<StrictDOMProps>('section'),
  select: viewTag<StrictDOMSelectProps>('select', undefined, htmlTemplates.select.type),
  span: textTag<StrictDOMProps>('span', undefined, htmlTemplates.span.type),
  strong: textTag<StrictDOMProps>('strong', { defaultProps: { fontWeight: 'bold' } }),
  sub: textTag<StrictDOMProps>('sub'),
  sup: textTag<StrictDOMProps>('sup'),
  textarea: textTag<StrictDOMTextAreaProps>('textarea', {
    isInput: true,
    defaultProps: { borderWidth: 1 },
  }),
  u: textTag<StrictDOMProps>('u', { defaultProps: { textDecorationLine: 'underline' } }),
  ul: viewTag<StrictDOMProps>('ul'),
}
