import { useState } from 'react'
import { Platform, ScrollView, StatusBar, useColorScheme } from 'react-native'
import { Button, Input, Paragraph, Slider, Switch, XStack, YStack } from 'thestralui'
import { GlassButton } from 'thestralui/glass/action'
import { deviceSettings } from '../../src/adapters/device-options.native'

export function PlatformDesignCase() {
  const { design } = deviceSettings
  const scheme = useColorScheme()
  const [saved, setSaved] = useState(false)
  const [preview, setPreview] = useState(false)
  return (
    <YStack flex={1} backgroundColor="background">
      {Platform.OS === 'android' && (
        <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
      )}
      <ScrollView contentContainerStyle={{ padding: 24 }}>
        <YStack gap={24}>
          <YStack gap={6}>
            <Paragraph testID="platform-design-map">
              {design
                ? `iOS ${design.ios}  ·  Android ${design.android}`
                : 'Component defaults'}
            </Paragraph>
            <Paragraph fontWeight="700" fontSize={30} lineHeight={1.25}>
              Notifications
            </Paragraph>
          </YStack>
          <YStack gap={14}>
            <Input aria-label="Reminder name" defaultValue="Evening recap" />
            <XStack alignItems="center" justifyContent="space-between" minHeight={48}>
              <Paragraph>Daily reminders</Paragraph>
              <Switch aria-label="Daily reminders" defaultChecked>
                <Switch.Thumb />
              </Switch>
            </XStack>
            <YStack gap={4}>
              <Paragraph>Alert volume</Paragraph>
              <Slider defaultValue={[65]} height={48}>
                <Slider.Track>
                  <Slider.TrackActive />
                </Slider.Track>
                <Slider.Thumb index={0} aria-label="Alert volume" />
              </Slider>
            </YStack>
            <GlassButton
              title={preview ? 'Stop preview' : 'Preview alert'}
              onPress={() => setPreview(!preview)}
            />
            <Button onPress={() => setSaved(true)}>
              {saved ? 'Changes saved' : 'Save changes'}
            </Button>
          </YStack>
          <YStack borderTopWidth={1} borderColor="border-color" paddingTop={18} gap={8}>
            <Paragraph fontWeight="600">Component overrides</Paragraph>
            <XStack alignItems="center" justifyContent="space-between" minHeight={48}>
              <Paragraph>Always native</Paragraph>
              <Switch aria-label="Always native" native defaultChecked>
                <Switch.Thumb />
              </Switch>
            </XStack>
            <XStack alignItems="center" justifyContent="space-between" minHeight={48}>
              <Paragraph>Always same-style</Paragraph>
              <Switch aria-label="Always same-style" native={false} defaultChecked>
                <Switch.Thumb />
              </Switch>
            </XStack>
          </YStack>
        </YStack>
      </ScrollView>
    </YStack>
  )
}
