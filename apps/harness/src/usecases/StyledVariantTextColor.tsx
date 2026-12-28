import { Text, Theme, styled } from 'thestralui'

const Sample = styled(Text, {
  color: 'color',
  variants: {
    selected: { true: { color: 'color-10' } },
  } as const,
})

export function StyledVariantTextColor() {
  return (
    <Theme name="blue">
      <Sample testID="default-flat">Base color</Sample>
      <Sample testID="default" disableOptimization>
        Runtime base color
      </Sample>
      <Sample testID="active-flat" selected>
        Variant color
      </Sample>
      <Sample testID="active" selected disableOptimization>
        Runtime variant color
      </Sample>
    </Theme>
  )
}
