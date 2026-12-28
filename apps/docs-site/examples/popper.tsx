import { Popper, PopperAnchor, PopperContent, Text, YStack } from 'thestralui'

export const summary = 'Position a short annotation next to the text it describes.'
export const variants =
  'Set placement to choose a side. Use offset for spacing and allowFlip to move the annotation when there is too little room.'
export const accessibility =
  'Positioning adds no interaction semantics. Connect descriptive text to the anchor with aria-describedby.'

export default function Example() {
  return (
    <YStack p="4" minH={90}>
      <Popper scope="reading-note" placement="top" offset={4} allowFlip>
        <PopperAnchor scope="reading-note" asChild>
          <Text aria-describedby="note-duration">Field notes</Text>
        </PopperAnchor>
        <PopperContent scope="reading-note" backgroundColor="background" p="1">
          <Text id="note-duration">4 minute read</Text>
        </PopperContent>
      </Popper>
    </YStack>
  )
}
