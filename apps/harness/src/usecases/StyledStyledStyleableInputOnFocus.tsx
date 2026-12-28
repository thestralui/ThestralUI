import { useState } from 'react'
import { createStyledHOC, Input, styled } from 'thestralui'

const StyledInput = styled(Input, {
  variants: {
    outline: { strong: { borderColor: 'red focus:blue', borderWidth: '5px focus:10px' } },
  } as const,
})
const OuterFrame = styled(StyledInput, { displayName: 'OuterEditorFrame' })
const ForwardedField = createStyledHOC(OuterFrame, function RenderInput(props, ref) {
  return <StyledInput {...props} ref={ref} />
})

export function StyledStyledStyleableInputOnFocus() {
  const [entries, increment] = useState(0)
  return (
    <ForwardedField
      aria-label="Nested editor"
      id="onFocus"
      outline="strong"
      onFocus={() => increment((count) => count + 1)}
      data-onfocus={entries > 0}
    />
  )
}
