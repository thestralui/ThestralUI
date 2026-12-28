import { PortalHost, PortalItem, Text, YStack } from 'thestralui'

export const summary =
  'Render a status message inside a named host elsewhere in the component tree.'
export const variants =
  'PortalItem targets a named PortalHost. Use Portal when content needs a separate layer over the whole viewport.'
export const accessibility =
  'Put the host in a predictable reading position. A status region can announce updates without moving keyboard focus.'

export default function Example() {
  return (
    <YStack gap="2">
      <PortalItem hostName="import-status">
        <Text>Three notes imported.</Text>
      </PortalItem>
      <Text fontWeight="600">Import log</Text>
      <YStack role="status" borderWidth={1} borderColor="border-color" p="2">
        <PortalHost name="import-status" />
      </YStack>
    </YStack>
  )
}
