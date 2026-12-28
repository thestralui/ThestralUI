import { Button, XGroup, YStack } from 'thestralui'

export function GroupUseCases() {
  return (
    <YStack gap="3">
      {(['simple', 'composite'] as const).map((mode) => (
        <YStack key={mode} gap="3">
          {(['group', 'disabled-group', 'group-no-radius-pass'] as const).map(
            (scenario) => {
              const disabled = scenario === 'disabled-group'
              const composite = mode === 'composite'
              const ordinary = (id: string, index: number) => {
                const exception = disabled && index === 3
                const lastDisabled = !composite && scenario === 'group' && index === 4
                const button = (
                  <Button
                    key={id}
                    disabled={exception ? false : lastDisabled ? true : undefined}
                    testID={
                      exception
                        ? 'not-disabled'
                        : lastDisabled
                          ? 'simple-api-disabled-button'
                          : undefined
                    }
                  >
                    {id}
                  </Button>
                )
                return composite ? <XGroup.Item key={id}>{button}</XGroup.Item> : button
              }
              return (
                <XGroup
                  key={scenario}
                  disabled={disabled}
                  testID={`${mode}-api-${scenario}`}
                >
                  {['One', 'Two'].map(ordinary)}
                  {composite && scenario === 'group' && (
                    <>
                      {(['first', 'center', 'last'] as const).map((place) => (
                        <XGroup.Item key={place} forcePlacement={place}>
                          <Button testID={`composite-api-force-placement-${place}`}>
                            {place}
                          </Button>
                        </XGroup.Item>
                      ))}
                      <Button testID="not-using-item">Standalone</Button>
                    </>
                  )}
                  {['Three', 'Four', 'Five'].map((name, index) =>
                    ordinary(name, index + 2)
                  )}
                </XGroup>
              )
            }
          )}
        </YStack>
      ))}
    </YStack>
  )
}
