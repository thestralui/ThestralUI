import { useState } from 'react'
import { Alert } from '@thestralui/private-ui/alert'
import { Check } from 'thestralui/icons'
import { Button, YStack } from 'thestralui'

export function AlertFixture() {
  const [showWarning, setShowWarning] = useState(true)
  const [showDetails, setShowDetails] = useState(false)

  return (
    <YStack width="100%" maxWidth={520} px="4" gap="3">
      <Alert size="sm" title="Saving draft" />
      <Alert
        variant="success"
        title="Changes saved"
        description="Your team can see the latest version."
        icon={<Check size={18} />}
      />
      {showWarning && (
        <Alert
          variant="warning"
          title="Your session expires in five minutes"
          dismissLabel="Dismiss expiry warning"
          onDismiss={() => setShowWarning(false)}
        />
      )}
      <Alert
        size="lg"
        variant="danger"
        title="Upload failed"
        description={
          showDetails ? 'report.pdf exceeds the 10 MB limit.' : 'One file was too large.'
        }
        action={
          <Button size="sm" onPress={() => setShowDetails(!showDetails)}>
            {showDetails ? 'Hide details' : 'Show details'}
          </Button>
        }
      />
    </YStack>
  )
}
