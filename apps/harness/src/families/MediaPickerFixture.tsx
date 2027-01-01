import { useState } from 'react'
import { Field, Text, YStack } from 'thestralui'
import { MediaPicker } from 'thestralui/media-picker'
import { choosePhoto } from 'thestralui/media-picker/expo'

export function MediaPickerFixture() {
  const [cancelled, setCancelled] = useState(false)
  return (
    <YStack gap={16}>
      <Field name="media" gap={8}>
        <Field.Label>Travel journal</Field.Label>
        <MediaPicker
          testID="media-drawn"
          native={false}
          label="Travel journal"
          multiple
          choose={choosePhoto}
          onCancel={() => setCancelled(true)}
          onValueChange={() => setCancelled(false)}
          defaultValue={[
            {
              source: 'device',
              kind: 'video',
              name: 'Beach.mp4',
              uri: 'file:///beach.mp4',
              id: 'beach',
              durationMs: 93000,
              bytes: null,
              mimeType: 'video/mp4',
            },
          ]}
        />
        <Field.Error />
      </Field>
      <Text testID="media-result">
        {cancelled ? 'Cancelled' : 'Choose a photo or video'}
      </Text>
      <MediaPicker
        testID="media-system"
        native
        label="Profile photo"
        kind="image"
        choose={choosePhoto}
      />
    </YStack>
  )
}
