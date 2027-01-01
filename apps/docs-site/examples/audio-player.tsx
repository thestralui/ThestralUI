import { useEffect, useId, useState } from 'react'
import { Input, Label, Text, YStack } from 'thestralui'
import { AudioPlayer } from 'thestralui/audio-player'
import { FilePicker, type PickedAsset } from 'thestralui/file-picker'

export const summary = 'Choose an audio recording, play it locally and add a transcript.'
export const variants =
  'Set startAt to begin at a chapter marker or use the player ref to jump to a cue.'
export const accessibility =
  'Provide a transcript with speech and meaningful sounds. It stays available if playback fails.'

export default function Example() {
  const id = useId()
  const [selection, setSelection] = useState<PickedAsset>()
  const [source, setSource] = useState<string | null>(null)
  const [description, setDescription] = useState('')

  useEffect(() => {
    if (selection?.source !== 'web') return
    const url = URL.createObjectURL(selection.file)
    setSource(url)
    return () => URL.revokeObjectURL(url)
  }, [selection])

  return (
    <YStack width="100%" maxWidth={440} gap={12}>
      <FilePicker
        label="Choose a local recording"
        accept={['audio/*']}
        onValueChange={([asset]) => {
          setSource(null)
          setDescription('')
          setSelection(asset)
        }}
      />
      <Label htmlFor={id}>Transcript</Label>
      <Input
        id={id}
        multiline
        numberOfLines={3}
        value={description}
        onChangeText={setDescription}
        placeholder="Transcribe the spoken words and describe any important sounds."
      />
      <AudioPlayer
        label="Local recording"
        source={source}
        transcript={
          <Text>{description || 'Enter a description in the field above.'}</Text>
        }
      />
    </YStack>
  )
}
