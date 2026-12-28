import { Anchor } from 'thestralui'

export const summary = 'Navigate to another document with a real web link.'
export const variants =
  'Supply href for the destination. Set target and rel when a link should open in another tab.'
export const accessibility =
  'Write link text that makes sense when read outside its paragraph.'

export default function Example() {
  return (
    <Anchor href="/docs/intro/installation/" textDecorationLine="underline">
      Install ThestralUI
    </Anchor>
  )
}
