import { LinearGradient } from 'thestralui/linear-gradient'

export const summary = 'Draw a color ramp across a weather map key.'
export const variants =
  'Provide two or more colors. Start and end select the direction, and locations position intermediate stops.'
export const accessibility =
  'Name a meaningful gradient and show its values in text when readers need to interpret a scale.'

export default function Example() {
  return (
    <LinearGradient
      aria-label="Color ramp from deep teal to pale gold"
      role="img"
      colors={['#254644', '#69957c', '#efdb94']}
      start={{ x: 0, y: 0.5 }}
      end={{ x: 1, y: 0.5 }}
      w={240}
      maxW="100%"
      h={56}
      rounded={8}
    />
  )
}
