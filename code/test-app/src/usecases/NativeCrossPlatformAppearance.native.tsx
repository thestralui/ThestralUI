import React, { useState } from 'react'
import {
  ScrollView,
  Text,
  TextInput,
  type TextProps,
  useColorScheme,
  useWindowDimensions,
} from 'react-native'
import { Button, ListItem, YStack } from 'thestralui'

export const workspaceDescription =
  'International product design and accessible mobile engineering working group'
const tripTitle = 'Review the trip plan with your team'

export function NativeCrossPlatformField() {
  return (
    <YStack padding="4">
      <Text nativeID="native-cross-platform-field-label">Workspace name</Text>
      <TextInput
        testID="native-cross-platform-field"
        accessibilityLabel="Workspace name"
        accessibilityLabelledBy="native-cross-platform-field-label"
      />
    </YStack>
  )
}

export function NativeCrossPlatformAppearance() {
  const scheme = useColorScheme()
  const { fontScale } = useWindowDimensions()
  const [complete, setComplete] = useState(false)
  const [lines, setLines] = useState('')
  const [wrappedTitle, setWrappedTitle] = useState(false)
  const [edited, setEdited] = useState(false)
  const titleProps: Pick<TextProps, 'testID' | 'onTextLayout'> = {
    testID: wrappedTitle
      ? 'native-cross-platform-trip-wrapped'
      : 'native-cross-platform-trip-title',
    onTextLayout: ({ nativeEvent: { lines } }) => {
      setWrappedTitle(
        lines.length > 1 && lines.map((line) => line.text.trim()).join(' ') === tripTitle
      )
    },
  }
  return (
    <ScrollView
      testID="native-cross-platform-journey-scroll"
      contentContainerStyle={{ padding: 24 }}
    >
      <YStack gap="4">
        <Text testID="native-cross-platform-appearance">{scheme}</Text>
        <Text testID="native-cross-platform-scale">{String(fontScale)}</Text>
        <Text
          testID="native-cross-platform-description"
          onTextLayout={(event) =>
            setLines(
              event.nativeEvent.lines
                .map((line) => line.text)
                .join('')
                .replace(/\s+/g, '')
            )
          }
        >
          {workspaceDescription}
        </Text>
        <Text testID="native-cross-platform-layout">
          {lines === workspaceDescription.replace(/\s+/g, '')
            ? 'Complete description'
            : 'Incomplete description'}
        </Text>
        <Button testID="native-cross-platform-confirm" onPress={() => setComplete(true)}>
          Confirm
        </Button>
        {complete && <Text testID="native-cross-platform-confirmed">Confirmed</Text>}
        <ListItem
          testID="native-cross-platform-trip"
          title={tripTitle}
          textProps={titleProps}
          iconAfter={
            <Button
              testID="native-cross-platform-trip-action"
              size="sm"
              onPress={() => setEdited(true)}
            >
              Edit
            </Button>
          }
        />
        {edited && <Text testID="native-cross-platform-trip-edited">Trip edited</Text>}
      </YStack>
    </ScrollView>
  )
}
