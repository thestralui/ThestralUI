import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import '@thestralui/web/reset.css'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Button,
  Dialog,
  Input,
  Select,
  Sheet,
  Tabs,
  ThestralUIProvider,
  createThestralUI,
} from 'thestralui'

// Fixed starter basket. Opening the dialog and saving its input verifies hydration and events.
const config = createThestralUI(getDefaultThestralUIConfig())

function DefaultApp() {
  const [name, setName] = useState('')
  const [saved, setSaved] = useState('')
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Tabs defaultValue="profile">
        <Tabs.List aria-label="Settings">
          <Tabs.Tab value="profile">Profile</Tabs.Tab>
        </Tabs.List>
        <Tabs.Content value="profile">
          <Dialog>
            <Dialog.Trigger asChild>
              <Button>Edit name</Button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Content>
                <Dialog.Title>Edit profile</Dialog.Title>
                <Dialog.Description>Enter a display name.</Dialog.Description>
                <Input aria-label="Name" value={name} onChangeText={setName} />
                <Dialog.Close asChild aria-label="Save">
                  <Button onPress={() => setSaved(name)}>Save</Button>
                </Dialog.Close>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog>
          <output id="saved-name">{saved}</output>
        </Tabs.Content>
      </Tabs>
      <Select defaultValue="public">
        <Select.Trigger aria-label="Visibility">
          <Select.Value placeholder="Public" />
        </Select.Trigger>
        <Select.Content>
          <Select.Viewport>
            <Select.Item value="public">
              <Select.ItemText>Public</Select.ItemText>
            </Select.Item>
          </Select.Viewport>
        </Select.Content>
      </Select>
      <Sheet open={false} snapPoints={[50]}>
        <Sheet.Container>Settings</Sheet.Container>
      </Sheet>
    </ThestralUIProvider>
  )
}

createRoot(document.getElementById('app')!).render(<DefaultApp />)
