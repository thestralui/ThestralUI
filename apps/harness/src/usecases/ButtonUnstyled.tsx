import { Button, styled } from 'thestralui'

const PlainButton = styled(Button, {
  variants: {
    minimal: {
      true: {
        padding: 0,
        borderWidth: 0,
        backgroundColor: 'transparent hover:transparent press:transparent',
        borderColor: 'transparent hover:transparent press:transparent',
      },
    },
  } as const,
})

const DefaultAction = styled(PlainButton, { minimal: true })
const OutlinedAction = styled(PlainButton, {
  minimal: true,
  variants: {
    minimal: { true: { borderColor: 'green', borderWidth: 2 } },
  } as const,
})

export function ButtonUnstyled() {
  return (
    <fieldset>
      <legend>Inherited button variants</legend>
      <OutlinedAction id="plain-merged">Review</OutlinedAction>
      <PlainButton id="plain-inline" minimal>
        Inspect
      </PlainButton>
      <DefaultAction id="plain-styled">Continue</DefaultAction>
    </fieldset>
  )
}
