import { Button, createStyledHOC, styled } from 'thestralui'

const Frame = styled(Button.Frame, { maxWidth: 180 })
const ButtonStyled = styled(Button, { maxWidth: 180 })

// A custom frame and a styled Button coexist in the same mounted tree.
const FrameAction = createStyledHOC(Frame, (props, ref) => (
  <Frame {...props} ref={ref} aria-label="Inspect record" />
))

export function ButtonCustom() {
  return (
    <>
      <FrameAction />
      <Button testID="button">Open record</Button>
      <ButtonStyled testID="button-styled">Close record</ButtonStyled>
    </>
  )
}
