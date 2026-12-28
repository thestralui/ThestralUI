import { useState } from 'react'
import { Input, styled } from 'thestralui'

const StyledInput = styled(Input, {
  variants: {
    outline: {
      enabled: { borderWidth: '5px focus:10px', borderColor: 'red focus:blue' },
    },
  } as const,
})

export function StyledInputOnFocus() {
  const [focused, reportFocus] = useState(false)
  return (
    <StyledInput
      id="onFocus"
      outline="enabled"
      aria-label="Styled editor"
      onFocus={() => reportFocus(true)}
      onBlur={() => reportFocus(false)}
      data-onfocus={focused}
    />
  )
}
