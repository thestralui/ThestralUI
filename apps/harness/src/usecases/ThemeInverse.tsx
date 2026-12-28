import { Square, Text, Theme, useThemeName, YStack } from 'thestralui'

function Patch({ id }: { id: string }) {
  return <Square id={id} testID={id} size={24} bg="background" />
}
function Name({ id }: { id: string }) {
  const name = useThemeName()
  return (
    <Text id={id} testID={id}>
      {name}
    </Text>
  )
}

const sample = { backgroundColor: 'var(--background)', width: 24, height: 24 }

export function ThemeInverse() {
  return (
    <YStack gap="2" testID="theme-inverse-root">
      {(['light', 'dark'] as const).map((scheme) => (
        <YStack key={scheme}>
          <Theme name={scheme}>
            <Patch id={`${scheme}-base`} />
            {(['inverse', 'black', 'white'] as const).map((alias) => (
              <Theme name={alias} key={alias}>
                <YStack bg="background">
                  <Name id={`${scheme}-${alias}-name`} />
                  <Patch id={`${scheme}-${alias}`} />
                  <Theme name="level2">
                    <Patch id={`${scheme}-${alias}-level2`} />
                  </Theme>
                </YStack>
              </Theme>
            ))}
            <Theme name="red">
              <Theme name="black">
                <Patch id={`${scheme}-red-black`} />
              </Theme>
            </Theme>
            <Patch id={`${scheme}-reference`} />
            <Theme name="level2">
              <Patch id={`${scheme}-reference-level2`} />
            </Theme>
          </Theme>
          <div className={`t_${scheme}`}>
            {['inverse', 'black', 'white'].map((alias) => (
              <div
                key={alias}
                id={`short-${scheme}-${alias}`}
                className={`t_${alias}`}
                style={sample}
              />
            ))}
          </div>
          <div id={`short-${scheme}`} className={`t_${scheme}`} style={sample} />
        </YStack>
      ))}
    </YStack>
  )
}
