import { useEffect, useId, useState } from 'react'
import { Input, Label, Text, YStack } from 'thestralui'
import { FilePicker, type PickedAsset } from 'thestralui/file-picker'
import { VideoPlayer } from 'thestralui/video-player'

export const summary =
  'Play a local clip and write a description that also works without video.'
export const variants =
  'Set aspectRatio to match a portrait clip or supply a poster to show before playback.'
export const accessibility =
  'Describe essential action and on-screen text in the transcript. Include speech and meaningful sounds.'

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
        label="Choose a local clip"
        accept={['video/*']}
        onValueChange={([asset]) => {
          setSource(null)
          setDescription('')
          setSelection(asset)
        }}
      />
      <Label htmlFor={id}>Clip description</Label>
      <Input
        id={id}
        multiline
        numberOfLines={3}
        value={description}
        onChangeText={setDescription}
        placeholder="Describe the action, spoken words and important on-screen text."
      />
      <VideoPlayer
        label="Local clip"
        source={source}
        transcript={
          <Text>{description || 'Enter a description in the field above.'}</Text>
        }
      />
    </YStack>
  )
}
