import React, { useState } from 'react'
import { isWeb } from '@thestralui/constants'
import {
  Button,
  Checkbox,
  Dialog,
  ListItem,
  RadioGroup,
  Select,
  Slider,
  Switch,
  Tabs,
  Text,
  View,
  YStack,
} from 'thestralui'
import { Toast, toast } from '@thestralui/toast'

export function NativeCrossPlatformButton() {
  const [saves, setSaves] = useState(0)
  return (
    <YStack>
      <Button aria-label="Save workspace" onPress={() => setSaves((n) => n + 1)}>
        Save workspace
      </Button>
      <Text>{saves === 1 ? 'Saved once' : String(saves)}</Text>
      <Button
        testID="native-cross-platform-sync"
        aria-label="Sync workspace"
        aria-busy
        disabled
        onPress={() => setSaves((n) => n + 1)}
      >
        Sync workspace
      </Button>
    </YStack>
  )
}

export function NativeCrossPlatformCheckbox() {
  return (
    <Checkbox aria-label="Notifications" width={48} height={48}>
      <Checkbox.Indicator />
    </Checkbox>
  )
}

export function NativeCrossPlatformSwitch() {
  return (
    <Switch aria-label="Automatic updates" width={64} height={40}>
      <Switch.Thumb />
    </Switch>
  )
}

export function NativeCrossPlatformRadioGroup() {
  return (
    <RadioGroup defaultValue="sms">
      <RadioGroup.Item aria-label="SMS" value="sms" width={48} height={48} />
      <RadioGroup.Item aria-label="Email" value="email" width={48} height={48} />
    </RadioGroup>
  )
}

export function NativeCrossPlatformTabs() {
  return (
    <Tabs defaultValue="overview">
      <Tabs.List>
        <Tabs.Tab value="overview" aria-label="Overview">
          Overview
        </Tabs.Tab>
        <Tabs.Tab value="details" aria-label="Details">
          Details
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Content value="overview" aria-label="Overview panel">
        <Text>Workspace overview</Text>
      </Tabs.Content>
      <Tabs.Content value="details" aria-label="Details panel">
        <Text>Workspace preferences</Text>
      </Tabs.Content>
    </Tabs>
  )
}

export function NativeCrossPlatformSelect() {
  const [open, setOpen] = useState(false)
  return (
    <YStack>
      <Select defaultValue="east" open={open} onOpenChange={setOpen}>
        <Select.Trigger aria-label="Workspace region">
          <Select.Value placeholder="East" />
        </Select.Trigger>
        <Select.Content>
          <Select.Viewport>
            <Select.Item value="east">
              <Select.ItemText>East</Select.ItemText>
            </Select.Item>
          </Select.Viewport>
        </Select.Content>
      </Select>
      <Text>{open ? 'Choosing region' : 'Region selected'}</Text>
    </YStack>
  )
}

export function NativeCrossPlatformSlider() {
  return (
    <Slider defaultValue={[50]} width={200} height={48}>
      <Slider.Track>
        <Slider.TrackActive />
      </Slider.Track>
      <Slider.Thumb aria-label="Volume" index={0} width={32} height={32} />
    </Slider>
  )
}

export function NativeCrossPlatformDialog() {
  return (
    <Dialog>
      <Dialog.Trigger asChild>
        <Button aria-label="Open details">Open details</Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content>
          <Dialog.Title>Workspace details</Dialog.Title>
          <Dialog.Description>Team members can edit this workspace.</Dialog.Description>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}

export function NativeCrossPlatformListItem() {
  const title = (
    <Text key="title" nativeID="native-cross-platform-title" accessible>
      Engineering
    </Text>
  )
  const subtitle = (
    <Text key="subtitle" nativeID="native-cross-platform-subtitle" accessible>
      Workspace members
    </Text>
  )
  const item = (
    <ListItem render="div" accessible={false}>
      <Text aria-hidden importantForAccessibility="no-hide-descendants">
        Engineering
      </Text>
      <View
        {...(!isWeb && {
          experimental_accessibilityOrder: [
            'native-cross-platform-title',
            'native-cross-platform-subtitle',
          ],
        })}
      >
        {isWeb ? [title, subtitle] : [subtitle, title]}
      </View>
    </ListItem>
  )
  return isWeb ? (
    <YStack role="list" aria-label="Workspaces">
      {item}
    </YStack>
  ) : (
    item
  )
}

export function NativeCrossPlatformToast() {
  return (
    <Toast duration={Infinity}>
      <Button
        aria-label="Show message"
        onPress={() =>
          toast('Workspace saved', {
            description: 'All changes are available.',
            duration: Infinity,
          })
        }
      >
        Show message
      </Button>
      <Toast.Viewport>
        <Toast.List
          renderItem={({ toast, index }) => (
            <Toast.Item toast={toast} index={index}>
              <Toast.Title>
                {typeof toast.title === 'function' ? toast.title() : toast.title}
              </Toast.Title>
              <Toast.Description>
                {typeof toast.description === 'function'
                  ? toast.description()
                  : toast.description}
              </Toast.Description>
            </Toast.Item>
          )}
        />
      </Toast.Viewport>
    </Toast>
  )
}
