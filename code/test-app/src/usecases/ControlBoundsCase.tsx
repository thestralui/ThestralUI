import { DirectionProvider } from '@thestralui/use-direction'
import { useState } from 'react'
import {
  ListItem,
  RadioGroup,
  Slider,
  Switch,
  Text,
  ToggleGroup,
  YStack,
} from 'thestralui'

export function ControlBoundsCase() {
  const [pressed, setPressed] = useState(0)
  const [checked, setChecked] = useState(false)
  return (
    <YStack gap={8} width={240}>
      <button type="button" onClick={() => setChecked(!checked)}>
        Change switch
      </button>
      <ListItem title="Save" subTitle="Details" onPress={() => setPressed(pressed + 1)} />
      <output>{pressed}</output>
      {[false, true].map((native) => (
        <RadioGroup
          key={String(native)}
          native={native}
          aria-label={native ? 'Native' : 'Drawn'}
          defaultValue="one"
        >
          <RadioGroup.Item value="one" aria-label="Save">
            <RadioGroup.Indicator />
          </RadioGroup.Item>
          <RadioGroup.Item value="two" aria-label="Details">
            <RadioGroup.Indicator />
          </RadioGroup.Item>
        </RadioGroup>
      ))}
      <DirectionProvider dir="rtl">
        <div dir="rtl">
          <Switch checked={checked} aria-label="Enabled">
            <Switch.Thumb id="knob" />
          </Switch>
        </div>
      </DirectionProvider>
      <div dir="rtl" style={{ display: 'grid', gap: 4 }}>
        <Switch checked={checked} aria-label="Inherited">
          <Switch.Thumb id="inherited-knob" />
        </Switch>
        <Switch checked={checked} aria-label="Overridden" dir="ltr">
          <Switch.Thumb id="overridden-knob" />
        </Switch>
      </div>
      <YStack id="rail" width={80}>
        <Slider defaultValue={[50]}>
          <Slider.Track>
            <Slider.TrackActive />
          </Slider.Track>
          <Slider.Thumb index={0} aria-label="Volume" />
        </Slider>
      </YStack>
      <ToggleGroup type="single" defaultValue="one" width={200}>
        <ToggleGroup.Item value="one" size={false}>
          <Text>
            Änderungen der Benachrichtigungseinstellungen für alle Teammitglieder
            speichern
          </Text>
        </ToggleGroup.Item>
        <ToggleGroup.Item value="two">
          <Text>Details</Text>
        </ToggleGroup.Item>
      </ToggleGroup>
    </YStack>
  )
}
