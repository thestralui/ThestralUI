import { Text } from 'thestralui'

export type SheetIntegrationStatusProps = {
  name: 'RNGH' | 'KBC'
  enabled: boolean
  showState?: boolean
  testID: string
}

export function SheetIntegrationStatus({
  name,
  enabled,
  testID,
}: SheetIntegrationStatusProps) {
  return <Text testID={testID}>{`${name}: ${enabled ? 'enabled' : 'disabled'}`}</Text>
}
