'use client'

// Styled Input/TextArea = the unstyled @thestralui/ui Input/TextArea behavior
// primitives + the default v2-look skin (theme palette, border, background, font
// family, hover/focus color styling, and the size table), layered here in
// `thestralui`. The behavior primitives keep only structural resets. Single skin
// definition; the shadcn registry item is generated from this file.
import {
  type ComponentSize,
  type GetProps,
  type ThestralUIComponent,
  type ThemeName,
} from '../../../styling/types/types'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { resolveSizing } from '../../../styling/resolveSizing'
import { type Variable } from '@thestralui/core/style/config/schema'
import { isWeb as runtimeIsWeb } from '../../../runtime/environment'
import { shouldRenderNativePlatform } from '../../../runtime/ports/control-mode'
import { styled } from '../../../styling/styled'
import { Theme } from '../../../styling/theme/Theme'
import { useFieldEditor } from './field-editor'
import { AdornedInput, type InputAdornments } from './input-adornments'
export type { InputAdornments } from './input-adornments'
import { nativeControlTarget } from '../../native-control-target'
import {
  Input as UiInput,
  TextArea as UiTextArea,
} from '@thestralui/ui/components/forms/input/index'

const isWeb =
  process.env.THESTRALUI_TARGET === 'web' ||
  (process.env.THESTRALUI_TARGET !== 'native' && runtimeIsWeb)

export type InputSize = ComponentSize | boolean

// Keep the dependency on the platform entry in the emitted declaration.
// Inferring the skin directly would bake the web editor's events into native builds.
type SizedField<
  Field extends typeof UiInput.__tama | typeof UiTextArea.__tama,
  Extra = {},
> = ThestralUIComponent<
  Field[0],
  Field[1],
  Field[2] & Extra,
  Field[3],
  { size?: InputSize },
  Field[5]
>

const fieldSize = styled.dynamic<InputSize>((value, env) => {
  const preset = resolveSizing(value, env)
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
  borderColor: isWeb
    ? 'border-color dark:hover:border-color-hover dark:focus:border-color-focus disabled:border-color-disabled dark:disabled:border-color-disabled'
    : 'border-color hover:border-color-hover focus:border-color-focus disabled:border-color-disabled',
  borderWidth: 1,
  // Leave the surface visible between the focused border and the ring.
  ...(isWeb && { outlineOffset: 'focus-visible:1px' as const }),
  outlineColor: 'focus-visible:outline-color disabled:border-color-disabled',
  outlineWidth: 'focus-visible:2px',
  outlineStyle: 'focus-visible:solid',
  variants: {
    size: fieldSize,
  },
  defaultVariants: {
    size: true,
  },
} as const

const customFieldBox =
  /^(?:style|boxSizing|fontSize|h|w|height|width|blockSize|writingMode|p[xytrbl]?|b[trbl]?w)$|^padding|^border(?!.*(?:Color|Radius)$)|^\$|Style$/

// Browsers estimate the default 20-character field from different glyphs.
// Reserve a font-relative measure that survives a font swap and still lets
// flex layout stretch or shrink the field. Firefox needs field-sizing to
// relinquish its built-in measure. Textareas keep their HTML rows and cols.
const intrinsicInputSize = {
  fieldSizing: 'content',
  contain: 'inline-size',
  containIntrinsicInlineSize: '12em',
} as const

// Reserve three quarters of a narrow field for its text.
function narrowFieldPadding(width: number) {
  return width / 8
}

const InputFrame = styled(UiInput, {
  displayName: 'Input',
  className: 'is_Input',
  ...inputSkin,
}).resolve((props, env) => {
  // A narrow explicit width opts out of the preferred touch width. Keep
  // padding small enough that the editor still has room for text.
  if (
    !isWeb &&
    typeof props.width === 'number' &&
    props.width >= 0 &&
    props.width < nativeControlTarget.minimum
  ) {
    return { minWidth: 0, paddingInline: narrowFieldPadding(props.width) }
  }
  if (
    !isWeb ||
    props.multiline ||
    (props.rows ?? 0) > 1 ||
    (props.numberOfLines ?? 0) > 1 ||
    (props.type && !/^(text|search|email|password|url|tel|number)$/i.test(props.type))
  )
    return
  // Some system fonts reserve a taller line than the compact preset requests.
  // An authored width can set the block axis under inherited vertical writing.
  if (
    (props.size === true ? env.sizing.default : props.size) !== 'xs' ||
    !env.sizing.sizes.xs ||
    (props.className && props.className !== 'is_Input')
  )
    return intrinsicInputSize
  for (const key in props) {
    if (customFieldBox.test(key)) return intrinsicInputSize
  }
  const space: Readonly<Record<string, Variable | undefined>> = env.tokens.space
  const inset = space[env.sizing.sizes.xs.paddingBlock]?.variable
  return inset
    ? { ...intrinsicInputSize, maxBlockSize: `calc(1lh + 2 * ${inset} + 2px)` }
    : intrinsicInputSize
})

const TextAreaFrame = styled(UiTextArea, {
  displayName: 'TextArea',
  className: 'is_TextArea',
  ...inputSkin,
})

// v5 provides field subthemes. Other configs can inherit the parent theme.
export const Input: SizedField<typeof UiInput.__tama, InputAdornments> =
  /* @__PURE__ */ createStyledHOC(
    InputFrame,
    function Input(
      { prefix, suffix, action, ...props }: GetProps<typeof InputFrame> & InputAdornments,
      ref
    ) {
      const adorned =
        props.type !== 'hidden' && (prefix != null || suffix != null || action)
      const system = !isWeb && shouldRenderNativePlatform(props.native)
      const editor = useFieldEditor(
        adorned ? (
          <AdornedInput
            {...props}
            prefix={prefix}
            suffix={suffix}
            action={action}
            ref={ref}
          />
        ) : system ? (
          <UiInput {...props} ref={ref} />
        ) : (
          <InputFrame ref={ref} {...props} />
        )
      )
      return system && !adorned ? (
        editor
      ) : (
        <Theme name={'Input' as ThemeName}>{editor}</Theme>
      )
    }
  )

// Preserve the platform's primary call signature when adding the size variant.
// On web this gives inline handlers a textarea target, while the regular styled
// signature still accepts handlers annotated for the earlier Input binding.
type TextAreaCall = typeof UiTextArea extends {
  (props: infer Primary): unknown
  (props: never): unknown
}
  ? React.FunctionComponent<Primary & { size?: InputSize }>
  : unknown
export const TextArea = createStyledHOC(TextAreaFrame, function TextArea(props, ref) {
  const system = !isWeb && shouldRenderNativePlatform(props.native)
  const editor = useFieldEditor(
    system ? <UiTextArea {...props} ref={ref} /> : <TextAreaFrame ref={ref} {...props} />
  )
  return system ? editor : <Theme name={'TextArea' as ThemeName}>{editor}</Theme>
}) as TextAreaCall & SizedField<typeof UiTextArea.__tama>

export type InputProps = GetProps<typeof Input>
export type TextAreaProps = GetProps<typeof TextArea>
