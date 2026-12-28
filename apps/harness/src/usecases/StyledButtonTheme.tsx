import { createStyledHOC, styled, Theme, View } from 'thestralui'
import { Button } from '../components/Button'

const InheritedFrame = styled(Button, { displayName: 'InheritedAction' })
const FixedFrame = styled(InheritedFrame, { backgroundColor: 'black' })
const Caption = styled(Button.Text, { fontWeight: '500' })

const InheritedAction = createStyledHOC(InheritedFrame, ({ children, ...props }, ref) => (
  <InheritedFrame {...props} ref={ref}>
    <Caption>{children}</Caption>
  </InheritedFrame>
))
const FixedAction = createStyledHOC(FixedFrame, ({ children, ...props }, ref) => (
  <FixedFrame {...props} ref={ref}>
    <Caption color="white">{children}</Caption>
  </FixedFrame>
))

export function StyledButtonTheme() {
  return (
    <Theme name="green">
      <InheritedAction id="test">Use theme surface</InheritedAction>
      <FixedAction id="test2">Use explicit surface</FixedAction>
      <Theme name="level2">
        <View id="test-theme-reference" backgroundColor="background" />
      </Theme>
    </Theme>
  )
}
