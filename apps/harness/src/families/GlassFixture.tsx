import { useState } from 'react'
import { Glass, GlassButton, Paragraph } from 'thestralui'
import { LinearGradient } from 'thestralui/linear-gradient'

export function GlassFixture() {
  const [tinted, setTinted] = useState(false)
  return (
    <LinearGradient
      colors={['red-500', 'yellow-400', 'blue-600']}
      start={[0, 0]}
      end={[1, 1]}
      rounded="6"
      p="5"
      gap="4"
    >
      <Glass tint={tinted ? 'blue-600/40' : undefined} rounded="6" p="4" gap="1">
        <Paragraph fontWeight="600">Regular glass</Paragraph>
        <Paragraph>Frosted over the backdrop</Paragraph>
      </Glass>
      <Glass.Group spacing="4" flexDirection="row" gap="3">
        <GlassButton
          title="Clear"
          accessibilityState={{ selected: !tinted }}
          onPress={() => setTinted(false)}
        />
        <GlassButton
          title="Tinted"
          tint="blue-600/40"
          prominent
          accessibilityState={{ selected: tinted }}
          onPress={() => setTinted(true)}
        />
      </Glass.Group>
    </LinearGradient>
  )
}
