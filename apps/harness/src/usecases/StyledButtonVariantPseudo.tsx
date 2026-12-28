import { useState } from 'react'
import { Button, styled } from 'thestralui'

const StyledButton = styled(Button, {
  variants: {
    status: {
      editing: {
        backgroundColor: 'yellow hover:green press:red',
        color: 'black hover:white press:black',
      },
    },
  } as const,
})

export function StyledButtonVariantPseudo() {
  const [applied, setApplied] = useState(false)
  return (
    <StyledButton id="test" status="editing" onPress={() => setApplied(!applied)}>
      {applied ? 'Undo edit' : 'Apply edit'}
    </StyledButton>
  )
}
