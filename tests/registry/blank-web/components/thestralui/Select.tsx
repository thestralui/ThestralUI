'use client'

// Styled Select = the unstyled @thestralui/ui Select behavior primitive + the
// default v2-look skin, layered here in `thestralui`. Single skin definition; the
// shadcn registry item is generated from this file. Consumers can replace the default symbols.
//
// Each named size projects the shared control sizing table into static variants.
import {
  nativeControlTarget,
  ControlSymbol,
  labelTruncation,
  Select as SelectBehavior,
  SelectNativeComponentContext,
  type SelectProps as SelectBehaviorProps,
  type SelectScopedProps,
  SizableText,
} from 'thestralui/unstyled'

const small = { fontSize: 'sm', lineHeight: 'sm' } as const

// The label size variant shared by Select options, native Select and tab triggers.
const controlTextSize = {
  xs: { fontSize: 'xs', lineHeight: 'xs' },
  sm: small,
  md: small,
  lg: { fontSize: 'base', lineHeight: 'base' },
  xl: { fontSize: 'lg', lineHeight: 'lg' },
  true: small,
} as const

import {
  type ComponentSize,
  createStyledContext,
  defaultSizing,
  isWeb,
  styled,
  withStaticProperties,
  htmlTemplates,
} from 'thestralui/styling'

// appearance: none drops the platform arrow, so the skin draws its own chevron:
// two 5px gradient strokes in currentColor (it follows the theme), centered in
// where the trigger's 16px icon sits, one 16px box in from the inline padding
const chevronStops =
  'transparent calc(50% - 0.75px), currentColor calc(50% - 0.75px) calc(50% + 0.75px), transparent calc(50% + 0.75px)'

const selectChevron = {
  backgroundImage: `linear-gradient(45deg, ${chevronStops}), linear-gradient(-45deg, ${chevronStops})`,
  backgroundRepeat: 'no-repeat',
  backgroundSize: '5px 5px',
} as const

function selectChevronInsets<Padding extends string>(padding: Padding) {
  return {
    paddingInlineStart: padding,
    paddingInlineEnd: `calc(${padding} + 20px)` as const,
    backgroundPosition: `calc(100% - ${padding} - 7.75px) 50%, calc(100% - ${padding} - 3.25px) 50%`,
  } as const
}

export type SelectSize = ComponentSize | boolean

// The menu uses the same dimensions with the v5 and v6 trigger scales.
const menuMetrics = {
  labelInline: 10,
  labelBlock: 6,
  itemCorner: 6,
  gutter: 4,
  elevation: '0 12px 28px rgba(0, 0, 0, 0.2)',
} as const

const SelectContext = createStyledContext<{ size?: SelectSize; disabled?: boolean }>({
  size: 'md',
  disabled: undefined,
})

type SizeName = keyof typeof defaultSizing.sizes
type Rung = (typeof defaultSizing.sizes)[SizeName]

function frameSize({ paddingInline, paddingBlock, radius }: Rung) {
  return { paddingInline, paddingBlock, borderRadius: radius, gap: paddingBlock }
}

const defaults = { size: 'md' } as const

function selectSizing<Style extends object>(style: (rung: Rung) => Style) {
  const size = {} as Record<SizeName | 'true', Style>
  for (const key of Object.keys(defaultSizing.sizes) as SizeName[]) {
    size[key] = style(defaultSizing.sizes[key])
  }
  size.true = size.md
  return { variants: { size }, defaultVariants: defaults }
}

const selectText = {
  context: SelectContext,
  variants: { size: controlTextSize },
  defaultVariants: defaults,
}

// Text, padding and borders set the intrinsic height and let larger text reflow.
const selectNativeSizing = selectSizing((rung) => {
  const { fontSize } = rung
  // Cap the decorative inset relative to the available inline size. Two
  // unbounded xl insets and the chevron alone used to require 86px.
  const padding = `min(${Number(rung.paddingInline) * 4}px, 15%)` as const

  return {
    ...frameSize(rung),
    fontSize,
    lineHeight: fontSize,
    ...selectChevronInsets(padding),
  }
})

// The HTML select inherits its label's opacity on hover and press.
const nativeSelectBorder =
  'border-color hover:placeholder-color/83 dark:hover:placeholder-color/55 press:color/67 dark:press:color/39 disabled:border-color-disabled dark:disabled:border-color-disabled'

const SelectNative = styled(SizableText, {
  displayName: 'SelectNative',
  render: isWeb ? htmlTemplates.select : htmlTemplates.select.type,
  backgroundColor: 'background hover:background-hover disabled:background/45',
  borderColor: isWeb ? nativeSelectBorder : 'border-color disabled:border-color-disabled',
  borderWidth: 1,
  ...(isWeb && {
    outlineStyle: 'focus-visible:solid',
    outlineColor: 'focus-visible:var(--t-focus-ring, var(--outline-color))',
    outlineWidth: 'focus-visible:2px',
    outlineOffset: 'focus-visible:1px',
  }),
  color: 'color disabled:placeholder-color',
  userSelect: 'none',
})

const SelectNativeSingle = styled(SelectNative, {
  displayName: 'SelectNativeSingle',
  ...selectChevron,
  ...selectNativeSizing,
})

// A multiple select is a listbox. It has no collapsed disclosure arrow.
const SelectNativeMultiple = styled(SelectNative, {
  displayName: 'SelectNativeMultiple',
  backgroundImage: 'none',
  ...selectSizing((rung) => ({
    ...frameSize(rung),
    fontSize: rung.fontSize,
    lineHeight: rung.fontSize,
    paddingInline: `min(${Number(rung.paddingInline) * 4}px, 15%)` as const,
  })),
})

const selectRow = {
  context: SelectContext,
  width: '100%',
  maxWidth: '100%',
  flexWrap: 'nowrap',
  justifyContent: 'space-between',
  outlineColor: 'focus-visible:outline-color disabled:border-color-disabled',
  outlineStyle: 'focus-visible:solid',
} as const

export const SelectTrigger = styled(SelectBehavior.Trigger, {
  displayName: 'SelectTrigger',
  ...selectRow,
  ...(!isWeb && { flexShrink: 1, minWidth: 0 }),
  backgroundColor:
    'background hover:background-hover press:background-press disabled:background/45',
  borderColor: isWeb
    ? 'border-color dark:hover:border-color-hover disabled:border-color-disabled dark:disabled:border-color-disabled'
    : 'border-color hover:border-color-hover disabled:border-color-disabled',
  borderWidth: 1,
  outlineWidth: 'focus-visible:2px',
  ...(isWeb && { outlineOffset: 'focus-visible:1px' }),
  ...selectSizing(frameSize),
})

export const SelectValue = styled(SelectBehavior.Value, {
  displayName: 'SelectValue',
  color: 'color disabled:placeholder-color',
  ...selectText,
}).resolve(labelTruncation)

const downChevron = <ControlSymbol name="down" />

export const SelectIcon = styled(SelectBehavior.Icon, {
  context: SelectContext,
  displayName: 'SelectIcon',
  ...(isWeb && { lineHeight: 1 }),
  marginInlineStart: 'auto',
  children: downChevron,
})

export const SelectGroup = styled(SelectBehavior.Group, {
  displayName: 'SelectGroup',
  width: '100%',
})

export const SelectLabel = styled(SelectBehavior.Label, {
  displayName: 'SelectLabel',
  color: 'color-10',
  fontWeight: '600',
  paddingHorizontal: menuMetrics.labelInline,
  paddingVertical: menuMetrics.labelBlock,
  ...selectText,
})

export const SelectItem = styled(SelectBehavior.Item, {
  displayName: 'SelectItem',
  ...selectRow,
  // Adjacent options need their own touch area inside each row's layout.
  ...(process.env.THESTRALUI_TARGET === 'native' && nativeControlTarget.minimumFrame),
  overflow: 'hidden',
  cursor: 'default',
  outlineOffset: -1,
  borderRadius: menuMetrics.itemCorner,
  backgroundColor: 'hover:background-hover press:background-press focus:background-focus',
  outlineWidth: 'focus-visible:1px',
  // Limit the hover fade while the keyboard ring is visible.
  ...(isWeb && { opacity: 'light:focus:hover:0.93' }),
  ...selectSizing(
    ({ paddingInline: paddingHorizontal, paddingBlock: paddingVertical }) => ({
      gap: paddingVertical,
      paddingHorizontal,
      paddingVertical,
    })
  ),
})

export const SelectItemText = styled(SelectBehavior.ItemText, {
  displayName: 'SelectItemText',
  color: 'color',
  userSelect: 'none',
  ...selectText,
}).resolve(labelTruncation)

export const SelectItemIndicator = styled(SelectBehavior.ItemIndicator, {
  displayName: 'SelectItemIndicator',
  alignItems: 'center',
  justifyContent: 'center',
  marginInlineStart: 'auto',
  children: <ControlSymbol name="check" size={14} />,
})

export const SelectIndicator = styled(SelectBehavior.Indicator, {
  displayName: 'SelectIndicator',
  backgroundColor: 'background-focus',
  borderRadius: menuMetrics.itemCorner,
})

export const SelectViewport = styled(SelectBehavior.Viewport, {
  displayName: 'SelectViewport',
  backgroundColor: 'background',
  borderColor: 'border-color',
  borderRadius: '5',
  borderWidth: 1,
  maxHeight: 300,
  padding: menuMetrics.gutter,
  boxShadow: menuMetrics.elevation,
})

const scrollButtonStyle = {
  alignItems: 'center',
  backgroundColor: 'background',
  height: 28,
  justifyContent: 'center',
} as const

export const SelectScrollUpButton = styled(SelectBehavior.ScrollUpButton, {
  displayName: 'SelectScrollUpButton',
  ...scrollButtonStyle,
  children: <ControlSymbol name="up" />,
})

export const SelectScrollDownButton = styled(SelectBehavior.ScrollDownButton, {
  displayName: 'SelectScrollDownButton',
  ...scrollButtonStyle,
  children: downChevron,
})

export const SelectSeparator = styled(SelectBehavior.Separator, {
  displayName: 'SelectSeparator',
  backgroundColor: 'border-color',
  height: 1,
  marginVertical: menuMetrics.gutter,
})

export type SelectRootProps<
  Value extends string,
  Multiple extends boolean | undefined = false,
> = Omit<SelectScopedProps<SelectBehaviorProps<Value, Multiple>>, 'size'> & {
  size?: SelectSize
}

export function SelectRoot<
  Value extends string = string,
  Multiple extends boolean | undefined = false,
>({ size = true, ...props }: SelectRootProps<Value, Multiple>) {
  return (
    <SelectNativeComponentContext.Provider
      value={props.multiple ? SelectNativeMultiple : SelectNativeSingle}
    >
      <SelectContext.Provider size={size}>
        <SelectBehavior.Root<Value, Multiple> size={size} {...props} />
      </SelectContext.Provider>
    </SelectNativeComponentContext.Provider>
  )
}

export const selectParts = {
  Adapt: SelectBehavior.Adapt,
  Content: SelectBehavior.Content,
  FocusScope: SelectBehavior.FocusScope,
  Group: SelectGroup,
  Icon: SelectIcon,
  Indicator: SelectIndicator,
  Item: SelectItem,
  ItemIndicator: SelectItemIndicator,
  ItemText: SelectItemText,
  Label: SelectLabel,
  ScrollDownButton: SelectScrollDownButton,
  ScrollUpButton: SelectScrollUpButton,
  Separator: SelectSeparator,
  Trigger: SelectTrigger,
  Value: SelectValue,
  Viewport: SelectViewport,
}

export const Select = withStaticProperties(SelectRoot, {
  Root: SelectRoot,
  ...selectParts,
})
