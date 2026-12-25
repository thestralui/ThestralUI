// Styled Input/TextArea = the unstyled @thestralui/ui Input/TextArea behavior
// primitives + the default v2-look skin (theme palette, border, background, font
// family, hover/focus color styling, and the size table), layered here in
// `thestralui`. The behavior primitives keep only structural resets. Single skin
// definition; the shadcn registry item is generated from this file.
import {
  type ComponentSize,
  createStyledHOC,
  defaultSizing,
  type GetProps,
  isWeb as runtimeIsWeb,
  shouldRenderNativePlatform,
  styled,
  Theme,
  type ThemeName,
} from '@thestralui/core'
import { nativeControlTarget } from '@thestralui/helpers-thestralui'
import { Input as UiInput, TextArea as UiTextArea } from '@thestralui/input'

const isWeb =
  process.env.THESTRALUI_TARGET === 'web' ||
  (process.env.THESTRALUI_TARGET !== 'native' && runtimeIsWeb)

export type InputSize = ComponentSize | boolean

type NamedSize = keyof typeof defaultSizing.sizes

const fieldSize = styled.dynamic<NamedSize | boolean>((value) => {
  const key = value === true ? 'md' : value
  if (typeof key !== 'string') return
  const preset = defaultSizing.sizes[key]
  if (!preset?.fontSize) return
  const { paddingInline, paddingBlock, radius, fontSize } = preset
  return {
    ...nativeControlTarget.minimumFrame,
    paddingInline,
    paddingBlock,
    borderRadius: radius,
    fontSize,
    lineHeight: isWeb ? fontSize : undefined,
  }
})

const inputSkin = {
  fontFamily: 'body',
  lineHeight: isWeb ? 'sm' : undefined,
  color: 'color disabled:placeholder-color',
  placeholderTextColor: 'placeholder-color',
  backgroundColor: 'background disabled:background/45',
  borderColor:
    'border-color hover:border-color-hover focus:border-color-focus disabled:border-color-disabled',
  borderWidth: 1,
  outlineColor: 'focus-visible:outline-color disabled:border-color-disabled',
  outlineWidth: 'focus-visible:2px',
  outlineStyle: 'focus-visible:solid',
  variants: {
    size: fieldSize,
  },
  defaultVariants: {
    size: 'md',
  },
} as const

const customFieldBox =
  /^(?:style|boxSizing|fontSize|h|w|height|width|blockSize|writingMode|p[xytrbl]?|b[trbl]?w)$|^padding|^border(?!.*(?:Color|Radius)$)|^\$|Style$/

const InputFrame = styled(UiInput, {
  displayName: 'Input',
  className: 'is_Input',
  ...inputSkin,
}).resolve((props, env) => {
  // Some system fonts reserve a taller line than the compact preset requests.
  // An authored width can set the block axis under inherited vertical writing.
  if (
    !isWeb ||
    props.size !== 'xs' ||
    props.multiline ||
    (props.rows ?? 0) > 1 ||
    (props.numberOfLines ?? 0) > 1 ||
    (props.className && props.className !== 'is_Input')
  )
    return
  for (const key in props) {
    if (customFieldBox.test(key)) return
  }
  const inset = env.tokens.space[defaultSizing.sizes.xs.paddingBlock]?.variable
  if (inset) return { maxBlockSize: `calc(1lh + 2 * ${inset} + 2px)` }
})

const TextAreaFrame = styled(UiTextArea, {
  displayName: 'TextArea',
  className: 'is_TextArea',
  ...inputSkin,
})

// v5 provides field subthemes. Other configs can inherit the parent theme.
export const Input = createStyledHOC(InputFrame, function Input(props, ref) {
  if (!isWeb && shouldRenderNativePlatform(props.native))
    return <UiInput {...props} ref={ref} />
  return (
    <Theme name={'Input' as ThemeName}>
      <InputFrame ref={ref} {...props} />
    </Theme>
  )
})

export const TextArea = createStyledHOC(TextAreaFrame, function TextArea(props, ref) {
  if (!isWeb && shouldRenderNativePlatform(props.native))
    return <UiTextArea {...props} ref={ref} />
  return (
    <Theme name={'TextArea' as ThemeName}>
      <TextAreaFrame ref={ref} {...props} />
    </Theme>
  )
})

export type InputProps = GetProps<typeof Input>
export type TextAreaProps = GetProps<typeof TextArea>
