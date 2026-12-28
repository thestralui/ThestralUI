import { Button, Popover, styled } from 'thestralui'

const PaintedLayer = styled(Popover.Content, {
  displayName: 'AnimatedPopoverLayer',
  transition: {
    preset: 'quick',
    opacity: { preset: 'quick', spring: { overshootClamping: true } },
  },
  opacity: '1 enter:0 exit:0',
  y: '0 enter:-10px exit:-10px',
  x: '0 enter:0 exit:0',
  bg: 'background',
  borderColor: 'border-color',
  borderWidth: 1,
  rounded: '3',
  p: '3',
  boxShadow: '0 4px 12px shadow-color',
})
export function PopoverContentStyledPlusAnimations() {
  const arrow = <Popover.Arrow borderColor="border-color" borderWidth={1} />
  return (
    <Popover>
      <Popover.Trigger asChild>
        <Button>Inspect animated surface</Button>
      </Popover.Trigger>
      <PaintedLayer aria-label="Styled surface">{arrow}</PaintedLayer>
    </Popover>
  )
}
