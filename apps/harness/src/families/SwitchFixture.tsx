import { Switch, YStack } from 'thestralui'

export function SwitchFixture() {
  return (
    <YStack gap="3">
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <YStack key={size} gap="2">
          {[false, true].map((checked) => (
            <Switch
              key={String(checked)}
              size={size}
              defaultChecked={checked}
              aria-label={size + (checked ? ' enabled' : ' disabled by default')}
            >
              <Switch.Thumb transition="quick" />
            </Switch>
          ))}
        </YStack>
      ))}
    </YStack>
  )
}
