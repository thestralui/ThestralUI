// Generated from packages/core/src/html and devtools/compiler/html.
// Run `bun run generate:html` in @thestralui/dom after changing a table.
// Do not edit by hand.

import type {
  StrictDOMAnchorProps,
  StrictDOMButtonProps,
  StrictDOMImageProps,
  StrictDOMInputProps,
  StrictDOMLabelProps,
  StrictDOMListItemProps,
  StrictDOMProps,
  StrictDOMTextAreaProps,
  StrictDOMVoidProps,
} from '@thestralui/dom'

import { stylePropsInput } from '@thestralui/helpers'
import { htmlTypography } from '@thestralui/dom/typography'
import { createComponent } from '../createComponent'
import type {
  StackNonStyleProps,
  StackStyleBase,
  StaticConfig,
  ThestralUIElement,
  ThestralUITextElement,
  TextNonStyleProps,
  TextProps,
  TextStylePropsBase,
} from '../types'
import { textStaticConfig } from '../views/textStaticConfig'
import type { ViewProps } from '../views/View'
import { viewStaticConfig } from '../views/viewStaticConfig'
import { domEventProps } from './domEventProps.native'
import {
  createDOMTagFactory,
  unsupportedDOMTag,
  type DOMTagSpec,
} from './htmlRuntime.native'
import { DOMImage, DOMText, DOMTextInput, DOMView } from './primitives.native'

/**
 * The semantic elements of the ThestralUI DOM contract, on native.
 *
 * The compiler rewrites these into the DOM primitives at build time and that
 * stays the fast path. Without it each tag is the same regular ThestralUI
 * component the web half builds, rendering its backing's primitive rather
 * than a literal element: the element defaults below are what the compiler
 * would have inlined, and `htmlRuntime.native.tsx` does the DOM prop mapping
 * and literal-text wrapping the compiler would have done structurally.
 */
const domTag = createDOMTagFactory({
  renamed: {
    'aria-label': 'accessibilityLabel',
    'aria-labelledby': 'accessibilityLabelledBy',
    'aria-modal': 'accessibilityViewIsModal',
    dir: 'writingDirection',
    'data-testid': 'testID',
    rows: 'numberOfLines',
  },
  nested: {
    'aria-busy': ['accessibilityState', 'busy'],
    'aria-checked': ['accessibilityState', 'checked'],
    'aria-disabled': ['accessibilityState', 'disabled'],
    'aria-expanded': ['accessibilityState', 'expanded'],
    'aria-selected': ['accessibilityState', 'selected'],
    'aria-valuemax': ['accessibilityValue', 'max'],
    'aria-valuemin': ['accessibilityValue', 'min'],
    'aria-valuenow': ['accessibilityValue', 'now'],
    'aria-valuetext': ['accessibilityValue', 'text'],
  },
  unsupportedProps: {
    'aria-activedescendant': 'no native equivalent',
    'aria-atomic': 'no native equivalent',
    'aria-autocomplete': 'no native equivalent',
    'aria-colcount': 'no native equivalent',
    'aria-colindex': 'no native equivalent',
    'aria-colindextext': 'no native equivalent',
    'aria-colspan': 'no native equivalent',
    'aria-controls': 'no native equivalent',
    'aria-current': 'no native equivalent',
    'aria-describedby':
      'react native has no described-by relationship; put the description in aria-label instead',
    'aria-details': 'no native equivalent',
    'aria-errormessage': 'no native equivalent',
    'aria-flowto': 'no native equivalent',
    'aria-haspopup': 'no native equivalent',
    'aria-invalid': 'no native equivalent',
    'aria-keyshortcuts': 'no native equivalent',
    'aria-level': 'no native equivalent',
    'aria-multiline': 'no native equivalent',
    'aria-multiselectable': 'no native equivalent',
    'aria-orientation': 'no native equivalent',
    'aria-owns': 'no native equivalent',
    'aria-placeholder': 'no native equivalent',
    'aria-posinset': 'no native equivalent',
    'aria-pressed': 'no native equivalent',
    'aria-readonly': 'no native equivalent',
    'aria-required': 'no native equivalent',
    'aria-roledescription': 'no native equivalent',
    'aria-rowcount': 'no native equivalent',
    'aria-rowindex': 'no native equivalent',
    'aria-rowindextext': 'no native equivalent',
    'aria-rowspan': 'no native equivalent',
    'aria-setsize': 'no native equivalent',
    'aria-sort': 'no native equivalent',
    autoFocus: 'focus a native element through a ref in an effect instead',
    elementTiming: 'element timing is a browser performance api',
    inert: 'no native equivalent',
    lang: 'no native equivalent',
    suppressHydrationWarning: 'no native equivalent',
    download: 'no native equivalent',
    href: 'native has no navigation; handle onClick and call your router or Linking',
    rel: 'no native equivalent',
    target: 'no native equivalent',
    decoding: 'no native equivalent',
    draggable: 'no native equivalent',
    fetchPriority: 'no native equivalent',
    loading: 'no native equivalent',
    checked: 'checkbox and radio inputs have no native rendering',
    defaultChecked: 'checkbox and radio inputs have no native rendering',
    for: 'native has no label association; wrap the control or drive it from your own state',
    label: 'no native equivalent',
    max: 'no native equivalent',
    min: 'no native equivalent',
    minLength: 'no native equivalent',
    multiple: 'no native equivalent',
    name: 'form field names only matter to a form submission, which native does not have',
    required: 'native has no form validation',
    step: 'no native equivalent',
  },
  unsupportedEvents: new Set([
    'onAuxClick',
    'onContextMenu',
    'onFocusIn',
    'onFocusOut',
    'onKeyUp',
    'onCopy',
    'onCut',
    'onPaste',
    'onFullscreenChange',
    'onFullscreenError',
    'onWheel',
    'onMouseMove',
    'onBeforeInput',
    'onInvalid',
    'onSelect',
  ]),
  dataPropNote: 'data-testid is the one exception and reaches testID on native',
  nativeInputTypes: new Set([
    'email',
    'number',
    'password',
    'search',
    'tel',
    'text',
    'url',
  ]),
  flexDefaults: {
    alignContent: 'stretch',
    alignItems: 'stretch',
    flexBasis: 'auto',
    flexDirection: 'row',
    flexShrink: 1,
    flexWrap: 'nowrap',
    justifyContent: 'flex-start',
  },
})

/**
 * CSS text properties may be authored on any element and inherited by
 * descendant text, including from a view-backed tag, which is why every tag
 * takes the text style props as well. The compiler builds the same set.
 */
const domValidStyles = {
  ...viewStaticConfig.validStyles,
  ...textStaticConfig.validStyles,
}

/** text-entry tags also lower the input color styles to TextInput props */
const domInputValidStyles = {
  ...domValidStyles,
  ...stylePropsInput,
}

const elementDefaults = { boxSizing: 'content-box', position: 'static' }
const blockDefaults = {
  alignItems: 'stretch',
  display: 'flex',
  flexBasis: 'auto',
  flexDirection: 'column',
  flexShrink: 0,
  flexWrap: 'nowrap',
  justifyContent: 'flex-start',
}

/** Construct a distinct configuration and default props object for each element. */
function nativeTag<
  Props extends Record<string, any>,
  Ref extends ThestralUIElement,
  NonStyle,
  Styles extends object,
>(
  tag: string,
  host: unknown,
  block: boolean,
  spec: DOMTagSpec,
  defaults?: StaticConfig['defaultProps']
) {
  const isInput = host === DOMTextInput
  const base = spec.inherits ? textStaticConfig : viewStaticConfig
  const frame = createComponent<Props, Ref, NonStyle, Styles>({
    ...base,
    validStyles: isInput ? domInputValidStyles : domValidStyles,
    isDOM: true,
    neverSkipProps: domEventProps,
    Component: host as StaticConfig['Component'],
    ...(isInput && { isInput: true }),
    defaultProps: {
      ...base.defaultProps,
      ...elementDefaults,
      ...(block && blockDefaults),
      ...defaults,
    },
  })
  return domTag(tag, frame, spec)
}

/** regular ThestralUI non-style props win when the strict DOM contract names the same prop */
type MergeHTMLProps<DOMProps, ThestralUIProps, ThestralUINonStyleProps> = Omit<
  DOMProps,
  keyof ThestralUINonStyleProps
> &
  ThestralUIProps

const a = nativeTag<
  MergeHTMLProps<StrictDOMAnchorProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMAnchorProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('a', DOMText, false, { inherits: true, role: 'link' })

const article = nativeTag<
  MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>,
  ThestralUIElement,
  MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>,
  StackStyleBase
>('article', DOMView, true, { wrapsLiteralText: true })

const aside = nativeTag<
  MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>,
  ThestralUIElement,
  MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>,
  StackStyleBase
>('aside', DOMView, true, { wrapsLiteralText: true })

const b = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('b', DOMText, false, { inherits: true }, { fontWeight: 'bold' })

const bdi = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('bdi', DOMText, false, { inherits: true })

const bdo = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('bdo', DOMText, false, { inherits: true })

const blockquote = nativeTag<
  MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>,
  ThestralUIElement,
  MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>,
  StackStyleBase
>('blockquote', DOMView, true, { wrapsLiteralText: true })

const br = nativeTag<
  MergeHTMLProps<StrictDOMVoidProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMVoidProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('br', DOMText, false, { inherits: true })

const button = nativeTag<
  MergeHTMLProps<StrictDOMButtonProps, ViewProps, StackNonStyleProps>,
  ThestralUIElement,
  MergeHTMLProps<StrictDOMButtonProps, StackNonStyleProps, StackNonStyleProps>,
  StackStyleBase
>(
  'button',
  DOMView,
  false,
  { wrapsLiteralText: true, role: 'button' },
  { borderWidth: 1 }
)

const code = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('code', DOMText, false, { inherits: true }, { fontFamily: htmlTypography.codeFamily })

const del = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('del', DOMText, false, { inherits: true }, { textDecorationLine: 'line-through' })

const div = nativeTag<
  MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>,
  ThestralUIElement,
  MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>,
  StackStyleBase
>('div', DOMView, true, { wrapsLiteralText: true })

const em = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('em', DOMText, false, { inherits: true }, { fontStyle: 'italic' })

const fieldset = nativeTag<
  MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>,
  ThestralUIElement,
  MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>,
  StackStyleBase
>('fieldset', DOMView, true, { wrapsLiteralText: true })

const footer = nativeTag<
  MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>,
  ThestralUIElement,
  MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>,
  StackStyleBase
>('footer', DOMView, true, { wrapsLiteralText: true })

const form = nativeTag<
  MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>,
  ThestralUIElement,
  MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>,
  StackStyleBase
>('form', DOMView, true, { wrapsLiteralText: true })

const h1 = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>(
  'h1',
  DOMText,
  true,
  { inherits: true, role: 'heading' },
  { fontSize: htmlTypography.headingSize, fontWeight: 'bold' }
)

const h2 = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>(
  'h2',
  DOMText,
  true,
  { inherits: true, role: 'heading' },
  { fontSize: htmlTypography.headingSize, fontWeight: 'bold' }
)

const h3 = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>(
  'h3',
  DOMText,
  true,
  { inherits: true, role: 'heading' },
  { fontSize: htmlTypography.headingSize, fontWeight: 'bold' }
)

const h4 = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>(
  'h4',
  DOMText,
  true,
  { inherits: true, role: 'heading' },
  { fontSize: htmlTypography.headingSize, fontWeight: 'bold' }
)

const h5 = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>(
  'h5',
  DOMText,
  true,
  { inherits: true, role: 'heading' },
  { fontSize: htmlTypography.headingSize, fontWeight: 'bold' }
)

const h6 = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>(
  'h6',
  DOMText,
  true,
  { inherits: true, role: 'heading' },
  { fontSize: htmlTypography.headingSize, fontWeight: 'bold' }
)

const header = nativeTag<
  MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>,
  ThestralUIElement,
  MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>,
  StackStyleBase
>('header', DOMView, true, { wrapsLiteralText: true, role: 'header' })

const hr = nativeTag<
  MergeHTMLProps<StrictDOMVoidProps, ViewProps, StackNonStyleProps>,
  ThestralUIElement,
  MergeHTMLProps<StrictDOMVoidProps, StackNonStyleProps, StackNonStyleProps>,
  StackStyleBase
>(
  'hr',
  DOMView,
  true,
  { wrapsLiteralText: true },
  { backgroundColor: 'black', height: 1 }
)

const i = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('i', DOMText, false, { inherits: true }, { fontStyle: 'italic' })

const img = nativeTag<
  MergeHTMLProps<StrictDOMImageProps, ViewProps, StackNonStyleProps>,
  ThestralUIElement,
  MergeHTMLProps<StrictDOMImageProps, StackNonStyleProps, StackNonStyleProps>,
  StackStyleBase
>('img', DOMImage, false, {}, { objectFit: 'fill' })

const input = nativeTag<
  MergeHTMLProps<StrictDOMInputProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMInputProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('input', DOMTextInput, false, { inherits: true, entry: 'input' }, { borderWidth: 1 })

const ins = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('ins', DOMText, false, { inherits: true }, { textDecorationLine: 'underline' })

const kbd = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('kbd', DOMText, false, { inherits: true }, { fontFamily: htmlTypography.codeFamily })

const label = nativeTag<
  MergeHTMLProps<StrictDOMLabelProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMLabelProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('label', DOMText, false, { inherits: true })

const li = nativeTag<
  MergeHTMLProps<StrictDOMListItemProps, ViewProps, StackNonStyleProps>,
  ThestralUIElement,
  MergeHTMLProps<StrictDOMListItemProps, StackNonStyleProps, StackNonStyleProps>,
  StackStyleBase
>('li', DOMView, true, { wrapsLiteralText: true, role: 'listitem' })

const main = nativeTag<
  MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>,
  ThestralUIElement,
  MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>,
  StackStyleBase
>('main', DOMView, true, { wrapsLiteralText: true })

const mark = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>(
  'mark',
  DOMText,
  false,
  { inherits: true },
  { backgroundColor: 'yellow', color: 'black' }
)

const nav = nativeTag<
  MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>,
  ThestralUIElement,
  MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>,
  StackStyleBase
>('nav', DOMView, true, { wrapsLiteralText: true })

const ol = nativeTag<
  MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>,
  ThestralUIElement,
  MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>,
  StackStyleBase
>('ol', DOMView, true, { wrapsLiteralText: true, role: 'list' })

const optgroup = unsupportedDOMTag(
  'optgroup',
  'native has no menu-based select control, so this tag is a native build error'
)

const option = unsupportedDOMTag(
  'option',
  'native has no menu-based select control, so this tag is a native build error'
)

const p = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('p', DOMText, true, { inherits: true })

const pre = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('pre', DOMText, true, { inherits: true }, { fontFamily: htmlTypography.codeFamily })

const s = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('s', DOMText, false, { inherits: true }, { textDecorationLine: 'line-through' })

const section = nativeTag<
  MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>,
  ThestralUIElement,
  MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>,
  StackStyleBase
>('section', DOMView, true, { wrapsLiteralText: true })

const select = unsupportedDOMTag(
  'select',
  'native has no menu-based select control, so this tag is a native build error'
)

const span = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('span', DOMText, false, { inherits: true })

const strong = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('strong', DOMText, false, { inherits: true }, { fontWeight: 'bold' })

const sub = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('sub', DOMText, false, { inherits: true })

const sup = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('sup', DOMText, false, { inherits: true })

const textarea = nativeTag<
  MergeHTMLProps<StrictDOMTextAreaProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMTextAreaProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>(
  'textarea',
  DOMTextInput,
  false,
  { inherits: true, entry: 'textarea' },
  { borderWidth: 1, verticalAlign: 'top' }
)

const u = nativeTag<
  MergeHTMLProps<StrictDOMProps, TextProps, TextNonStyleProps>,
  ThestralUITextElement,
  MergeHTMLProps<StrictDOMProps, TextNonStyleProps, TextNonStyleProps>,
  TextStylePropsBase
>('u', DOMText, false, { inherits: true }, { textDecorationLine: 'underline' })

const ul = nativeTag<
  MergeHTMLProps<StrictDOMProps, ViewProps, StackNonStyleProps>,
  ThestralUIElement,
  MergeHTMLProps<StrictDOMProps, StackNonStyleProps, StackNonStyleProps>,
  StackStyleBase
>('ul', DOMView, true, { wrapsLiteralText: true, role: 'list' })

export const html = {
  a,
  article,
  aside,
  b,
  bdi,
  bdo,
  blockquote,
  br,
  button,
  code,
  del,
  div,
  em,
  fieldset,
  footer,
  form,
  h1,
  h2,
  h3,
  h4,
  h5,
  h6,
  header,
  hr,
  i,
  img,
  input,
  ins,
  kbd,
  label,
  li,
  main,
  mark,
  nav,
  ol,
  optgroup,
  option,
  p,
  pre,
  s,
  section,
  select,
  span,
  strong,
  sub,
  sup,
  textarea,
  u,
  ul,
}
