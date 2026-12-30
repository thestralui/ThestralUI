import { useState } from 'react'
import {
  GlassBackdrop,
  GaugeGroup,
  ReaderRevealGroup,
  SystemTextField,
} from 'thestralui/glass/native'
import { GlassBackdrop as SharedBackdrop } from 'thestralui/glass/same-style'
import { Paragraph } from 'thestralui'

export function GlassReadingsFixture() {
  const [name, setName] = useState('Garden')
  return (
    <GlassBackdrop content={<Paragraph>Measurements</Paragraph>}>
      <SharedBackdrop content={<Paragraph>Location</Paragraph>}>
        <ReaderRevealGroup>
          <SystemTextField label="Room" value={name} onValueChange={setName} />
          <GaugeGroup
            readings={[{ label: name + ' humidity', value: 0.6 }]}
            spacing={8}
          />
        </ReaderRevealGroup>
      </SharedBackdrop>
    </GlassBackdrop>
  )
}
