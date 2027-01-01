import { useState } from 'react'
import { Button, Field, Form, Text, YStack } from 'thestralui'
import { RichTextEditor, RichTextViewer } from 'thestralui/rich-text'
import { RichTextViewer as StandaloneViewer } from 'thestralui/rich-text/viewer'

const importedNote =
  '<html><style>hidden stylesheet</style><script>hidden script</script>' +
  '<p onclick="void 0" style="display:none"><strong>Safe</strong> ' +
  '<a href="java&#x73;cript:void(0)">link</a>' +
  '<img src="data:image/png;base64,AA==" onerror="void 0"></p></html>'

export function RichTextFixture() {
  const [draft, setDraft] = useState('')
  const [saved, setSaved] = useState('')
  return (
    <YStack gap={20}>
      <Field gap={8} name="draft">
        <Field.Label>Meeting notes</Field.Label>
        <RichTextEditor
          native={false}
          label="Meeting notes"
          testID="rich-drawn"
          placeholder="Write a note"
          value={draft}
          onValueChange={setDraft}
        />
        <Field.Description>
          Select text or choose a format before typing.
        </Field.Description>
      </Field>
      <RichTextViewer
        native={false}
        testID="rich-preview"
        label="Note preview"
        value={draft}
      />
      <Text testID="rich-html">{draft}</Text>
      <Form<{ body: string }> gap={12} onSubmit={({ body }) => setSaved(body)}>
        <Field gap={8} name="body">
          <Field.Label>Imported note</Field.Label>
          <RichTextEditor
            native
            label="Imported note"
            testID="rich-system"
            defaultValue={importedNote}
          />
        </Field>
        <Form.Trigger asChild>
          <Button testID="rich-save">Save note</Button>
        </Form.Trigger>
        <Text testID="rich-saved">{saved}</Text>
      </Form>
      <StandaloneViewer
        native
        label="Original note preview"
        testID="rich-import"
        value={importedNote}
      />
    </YStack>
  )
}
