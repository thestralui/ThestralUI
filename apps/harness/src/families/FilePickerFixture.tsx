import { useState } from 'react'
import { Field, Text, YStack } from 'thestralui'
import { FilePicker } from 'thestralui/file-picker'
import { chooseFile } from 'thestralui/file-picker/expo'

export function FilePickerFixture() {
  const [count, setCount] = useState(0)
  const [cancelled, setCancelled] = useState(false)
  return (
    <YStack gap={16}>
      <Field name="receipts" gap={8}>
        <Field.Label>Receipts</Field.Label>
        <FilePicker
          label="Receipts"
          testID="file-drawn"
          native={false}
          multiple
          maxFiles={3}
          accept={['application/pdf']}
          choose={chooseFile}
          required
          onValueChange={() => {
            setCancelled(false)
            setCount((n) => n + 1)
          }}
          onCancel={() => setCancelled(true)}
          defaultValue={[
            {
              id: 'original',
              kind: 'file',
              source: 'device',
              uri: 'file:///local.pdf',
              mimeType: 'application/pdf',
              bytes: 1532,
              name: 'January.pdf',
            },
          ]}
        />
        <Field.Error />
      </Field>
      <Text testID="file-result">{cancelled ? 'Cancelled' : 'Changes ' + count}</Text>
      <FilePicker
        label="Attachments"
        testID="file-system"
        native
        choose={chooseFile}
        multiple
      />
    </YStack>
  )
}
