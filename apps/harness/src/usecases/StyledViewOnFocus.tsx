import { useState } from 'react'
import { View, styled } from 'thestralui'

const FocusSample = styled(View, {
  width: 48,
  height: 48,
  borderWidth: 5,
  borderColor: 'red',
  variants: {
    indicateFocus: { true: { borderColor: 'focus:blue', borderWidth: 'focus:10px' } },
  } as const,
})

export function StyledViewOnFocus() {
  const [focused, setFocused] = useState(false)
  return (
    <FocusSample
      id="onFocus"
      tabIndex={0}
      indicateFocus
      data-onfocus={focused}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    />
  )
}
