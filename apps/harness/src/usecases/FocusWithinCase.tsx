import { Component } from 'react'
import { Input, styled, Text, YStack } from 'thestralui'

class FieldSample extends Component<{ id: string }> {
  renders = 0
  render() {
    const { id } = this.props
    this.renders++
    return (
      <>
        <Text testID={`${id}-renders`}>{this.renders}</Text>
        <Input aria-label={id} testID={`${id}-input`} />
      </>
    )
  }
}

const Framed = styled(YStack, {
  borderWidth: '1px focus-within:2px',
  borderColor: '#ddd focus-within:blue',
  padding: 20,
})

export function FocusWithinCase() {
  return (
    <YStack gap="3">
      <YStack
        testID="direct-parent"
        padding={20}
        borderWidth="1px focus-within:2px"
        borderColor="#ddd focus-within:red"
      >
        <FieldSample id="direct" />
      </YStack>
      <Framed testID="styled-parent">
        <FieldSample id="styled" />
      </Framed>
      <YStack
        testID="animated-parent"
        padding={20}
        borderWidth="1px focus-within:2px"
        borderColor="#ddd focus-within:green"
        transition="quick"
      >
        <FieldSample id="animated" />
      </YStack>
    </YStack>
  )
}
