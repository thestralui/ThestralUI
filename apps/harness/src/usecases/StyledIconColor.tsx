import { Check } from '@thestralui/local-icons'
import { XStack, styled } from 'thestralui'

const ErrorMark = styled(Check, { color: 'red' })
const SuccessMark = styled(Check, { color: 'green' })

export function StyledIconColor() {
  return (
    <XStack gap="2">
      <ErrorMark testID="styled-red" />
      <ErrorMark testID="override-purple" color="purple" />
      <SuccessMark testID="styled-green" />
      <Check testID="direct-blue" color="blue" />
    </XStack>
  )
}
