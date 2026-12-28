import {
  Select,
  SelectGroup,
  SelectIcon,
  SelectIndicator,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectLabel,
  SelectRoot,
  type SelectRootProps,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  type SelectSize,
  SelectTrigger,
  SelectValue,
  SelectViewport,
  selectParts,
  styled,
  withStaticProperties,
} from 'thestralui'

export {
  Select,
  SelectGroup,
  SelectIcon,
  SelectIndicator,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectLabel,
  SelectRoot,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  SelectViewport,
  type SelectSize,
}

function AltSelectRoot<
  Value extends string = string,
  Multiple extends boolean | undefined = false,
>(props: SelectRootProps<Value, Multiple>) {
  return <SelectRoot<Value, Multiple> {...props} />
}

const AltTrigger = styled(SelectTrigger, {
  displayName: 'FixtureAltSelectTrigger',
  backgroundColor: 'purple-100',
  borderColor: 'purple-400',
  variants: {
    pill: {
      true: {
        borderRadius: 1000,
      },
    },
  } as const,
  defaultVariants: {
    pill: true,
  },
})

const AltValue = styled(SelectValue, {
  displayName: 'FixtureAltSelectValue',
  color: 'purple-700',
  fontFamily: 'monospace',
})

const AltItem = styled(SelectItem, {
  displayName: 'FixtureAltSelectItem',
  borderRadius: 1000,
  backgroundColor: 'hover:purple-200 focus:purple-200',
})

const AltItemText = styled(SelectItemText, {
  displayName: 'FixtureAltSelectItemText',
  color: 'purple-700',
  fontFamily: 'monospace',
})

const AltItemIndicator = styled(SelectItemIndicator, {
  displayName: 'FixtureAltSelectItemIndicator',
  children: '●',
})

const AltViewport = styled(SelectViewport, {
  displayName: 'FixtureAltSelectViewport',
  backgroundColor: 'purple-100',
  borderColor: 'purple-400',
  borderRadius: 22,
})

const AltScrollUpButton = styled(SelectScrollUpButton, {
  displayName: 'FixtureAltSelectScrollUpButton',
  backgroundColor: 'purple-100',
})

const AltScrollDownButton = styled(SelectScrollDownButton, {
  displayName: 'FixtureAltSelectScrollDownButton',
  backgroundColor: 'purple-100',
})

export const AltSelect = withStaticProperties(AltSelectRoot, {
  Root: AltSelectRoot,
  ...selectParts,
  Trigger: AltTrigger,
  Value: AltValue,
  Item: AltItem,
  ItemText: AltItemText,
  ItemIndicator: AltItemIndicator,
  Viewport: AltViewport,
  ScrollUpButton: AltScrollUpButton,
  ScrollDownButton: AltScrollDownButton,
})
