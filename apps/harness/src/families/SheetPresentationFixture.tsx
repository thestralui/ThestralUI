import { useState } from 'react'
import { Paragraph } from 'thestralui'
import { SystemPresentation } from 'thestralui/sheet'

export function SheetPresentationFixture() {
  const [open, setOpen] = useState(true)
  return (
    <>
      <Paragraph>Sheet host</Paragraph>
      <SystemPresentation kind="sheet" open={open} onOpenChange={setOpen}>
        <Paragraph>Native sheet contents</Paragraph>
      </SystemPresentation>
    </>
  )
}
