import { useState } from 'react'
import { createStyledHOC, Input, styled } from 'thestralui'

const StyledInput = styled(Input, {
  variants: {
    emphasis: {
      strong: { borderWidth: '5px focus:10px', borderColor: 'red focus:blue' },
    },
  } as const,
})
const FocusForwarder = createStyledHOC(StyledInput, function ForwardField(props, ref) {
  return <StyledInput {...props} ref={ref} />
})

export function StyledStyleableInputOnFocus() {
  const [active, setActive] = useState(false)
  return (
    <FocusForwarder
      id="onFocus"
      aria-label="Wrapped editor"
      emphasis="strong"
      data-onfocus={active}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
    />
  )
}
