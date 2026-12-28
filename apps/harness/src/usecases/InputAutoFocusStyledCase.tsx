import { useState } from 'react'
import { Button, Input, styled, YStack } from 'thestralui'

const FramedInput = styled(Input, { borderWidth: 2, borderColor: 'blue-400' })

export function InputAutoFocusStyledCase() {
  const [target, open] = useState<'plain' | 'styled'>()
  if (target === 'plain')
    return <Input testID="plain-autofocus" aria-label="Plain input" autoFocus />
  if (target === 'styled')
    return <FramedInput testID="styled-autofocus" aria-label="Styled input" autoFocus />
  return (
    <YStack gap="2">
      {(['plain', 'styled'] as const).map((name) => (
        <Button
          key={name}
          testID={`show-${name}`}
          onPress={() => open(name)}
        >{`Open ${name} input`}</Button>
      ))}
    </YStack>
  )
}
