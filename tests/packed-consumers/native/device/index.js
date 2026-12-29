import React, { useState } from 'react'
import { registerRootComponent } from 'expo'
import { Text, View } from 'react-native'
import { createThestralUI } from 'thestralui'
import { ThestralUIProvider } from 'thestralui/styling'
import { defaultConfig } from 'thestralui/presets/v6'
import { ButtonFrame, useButton } from 'thestralui/unstyled'
import { Checkbox } from 'thestralui/checkbox'
import { Switch } from 'thestralui/switch'

const config = createThestralUI(defaultConfig)

function SaveButton({ onPress }) {
  const { props } = useButton({ children: 'Save', onPress })
  return <ButtonFrame {...props} testID="packed-save" minHeight={48} />
}

function Consumer() {
  const [saved, setSaved] = useState(false)
  const [checked, setChecked] = useState(false)
  const [enabled, setEnabled] = useState(false)
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <View style={{ flex: 1, padding: 32, justifyContent: 'center', gap: 16 }}>
        <Text>Packed native consumer</Text>
        <SaveButton onPress={() => setSaved(true)} />
        <Checkbox
          testID="packed-check"
          accessibilityLabel="Select item"
          width={48}
          height={48}
          borderWidth={2}
          borderColor="#475569"
          backgroundColor={checked ? '#2563eb' : '#ffffff'}
          checked={checked}
          onCheckedChange={setChecked}
        />
        <Switch
          testID="packed-switch"
          accessibilityLabel="Enable alerts"
          width={80}
          height={48}
          justifyContent="center"
          backgroundColor={enabled ? '#2563eb' : '#475569'}
          checked={enabled}
          onCheckedChange={setEnabled}
        >
          <Switch.Thumb width={40} height={40} backgroundColor="#ffffff" />
        </Switch>
        <Text>{saved ? 'Saved' : 'Draft'}</Text>
        <Text>{checked ? 'Item selected' : 'Item clear'}</Text>
        <Text>{enabled ? 'Alerts enabled' : 'Alerts disabled'}</Text>
      </View>
    </ThestralUIProvider>
  )
}
registerRootComponent(Consumer)
