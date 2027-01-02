import { useState } from 'react'
import { Field, Text, YStack } from 'thestralui'
import { RichTextEditor } from 'thestralui/rich-text'
import { RichTextViewer } from 'thestralui/rich-text/viewer'

export const summary = 'Write a project update and preview the formatted note.'
export const variants =
  'Select a few words to format them, make a list, or turn the current paragraph into a heading.'
export const accessibility =
  'Every formatting button has a name and reports its state. Use Command or Control with B, I or U while typing.'

export default function Example() {
  const [note, setNote] = useState(
    '<h2>Launch day</h2><p>Meet in the <b>studio</b> at 10.</p>'
  )
  return (
    <YStack gap={16}>
      <Field name="update" gap={8}>
        <Field.Label>Project update</Field.Label>
        <RichTextEditor
          label="Project update"
          placeholder="Share a short update"
          value={note}
          onValueChange={setNote}
        />
      </Field>
      <Text>Preview</Text>
      <RichTextViewer label="Update preview" value={note} />
    </YStack>
  )
}
