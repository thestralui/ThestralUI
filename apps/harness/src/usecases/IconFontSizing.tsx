import { Moon } from '@thestralui/local-icons'
import { Button, YStack } from 'thestralui'

export function IconFontSizing() {
  return (
    <YStack gap="3" padding="4">
      <Moon testID="icon-2" size="2" />
      <Button testID="btn-2" size="sm" icon={Moon}>
        Small control
      </Button>
      <Moon testID="icon-8" size="8" />
      <Button testID="btn-6" size="lg" icon={Moon}>
        Large control
      </Button>
    </YStack>
  )
}
