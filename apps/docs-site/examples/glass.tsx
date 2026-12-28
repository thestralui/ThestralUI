import { Glass, H3, Text } from 'thestralui'
import { LinearGradient } from 'thestralui/linear-gradient'

export const summary = 'Show a ferry departure on a frosted panel over a gradient.'
export const variants =
  'The regular material blurs the backdrop. Set glassStyle to clear to show more of the gradient through the panel.'
export const accessibility =
  'Glass uses its solid surface color when readers reduce transparency. Check the text contrast on the gradient and on the solid surface.'

export default function Example() {
  return (
    <LinearGradient
      colors={['blue-400', 'green-300']}
      start={[0, 0]}
      end={[1, 1]}
      rounded="5"
      p="3"
    >
      <Glass rounded="4" p="3" gap="1">
        <H3>Harbor ferry</H3>
        <Text>Pier 3 · Boarding at 10:20 am</Text>
      </Glass>
    </LinearGradient>
  )
}
