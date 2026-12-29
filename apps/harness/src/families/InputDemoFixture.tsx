import { useState } from 'react'
import {
  Input as PackageInput,
  TextArea as PackageTextArea,
} from '@thestralui/ui/components/forms/input/index'
import { Input as UiInput, TextArea as UiTextArea } from 'thestralui/unstyled'
import {
  Input as BundleInput,
  TextArea as BundleTextArea,
  Text,
  YStack,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  { label: 'Package', Input: PackageInput, TextArea: PackageTextArea },
  { label: 'UI', Input: UiInput, TextArea: UiTextArea },
  { label: 'Bundle', Input: BundleInput, TextArea: BundleTextArea },
]

export function InputDemoFixture() {
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  return (
    <DemoVariants title="Postcard editor" variants={variants}>
      {({ Input, TextArea }) => (
        <YStack gap="3">
          <Input
            aria-label="Subject"
            placeholder="Subject"
            value={subject}
            onChangeText={setSubject}
            p="3"
            borderWidth={1}
            borderColor="border-color"
          />
          <TextArea
            aria-label="Message"
            placeholder="Write a message"
            maxLength={160}
            minHeight={100}
            value={message}
            onChangeText={setMessage}
            p="3"
            borderWidth={1}
            borderColor="border-color"
          />
          <Text>
            {subject || 'Untitled postcard'} · {160 - message.length} characters left
          </Text>
        </YStack>
      )}
    </DemoVariants>
  )
}
