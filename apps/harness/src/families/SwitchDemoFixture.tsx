import { useState } from 'react'
import {
  Switch as PackageSwitch,
  SwitchFrame as PackageSwitchFrame,
  SwitchStyledContext as PackageSwitchStyledContext,
  SwitchThumb as PackageSwitchThumb,
  SwitchThumbFrame as PackageSwitchThumbFrame,
} from '@thestralui/ui/components/forms/switch/index'
import {
  Switch as UiSwitch,
  SwitchFrame as UiSwitchFrame,
  SwitchStyledContext as UiSwitchStyledContext,
  SwitchThumb as UiSwitchThumb,
  SwitchThumbFrame as UiSwitchThumbFrame,
} from 'thestralui/unstyled'
import {
  Switch as BundleSwitch,
  SwitchFrame as BundleSwitchFrame,
  SwitchStyledContext as BundleSwitchStyledContext,
  SwitchThumb as BundleSwitchThumb,
  SwitchThumbFrame as BundleSwitchThumbFrame,
  Label,
  Text,
  XStack,
  YStack,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    Switch: PackageSwitch,
    SwitchFrame: PackageSwitchFrame,
    SwitchStyledContext: PackageSwitchStyledContext,
    SwitchThumb: PackageSwitchThumb,
    SwitchThumbFrame: PackageSwitchThumbFrame,
  },
  {
    label: 'UI',
    Switch: UiSwitch,
    SwitchFrame: UiSwitchFrame,
    SwitchStyledContext: UiSwitchStyledContext,
    SwitchThumb: UiSwitchThumb,
    SwitchThumbFrame: UiSwitchThumbFrame,
  },
  {
    label: 'Bundle',
    Switch: BundleSwitch,
    SwitchFrame: BundleSwitchFrame,
    SwitchStyledContext: BundleSwitchStyledContext,
    SwitchThumb: BundleSwitchThumb,
    SwitchThumbFrame: BundleSwitchThumbFrame,
  },
]

type Parts = (typeof variants)[number]

function SyncThumb({ SwitchThumb, SwitchStyledContext }: Parts) {
  const { active } = SwitchStyledContext.useStyledContext()
  return (
    <SwitchThumb
      width={22}
      height={22}
      bg={active ? 'color' : 'color-10'}
      borderRadius={11}
    />
  )
}

export function SwitchDemoFixture() {
  const [sync, setSync] = useState(true)
  return (
    <DemoVariants title="Sync preferences" variants={variants}>
      {(parts) => {
        const { Switch, SwitchFrame, SwitchThumbFrame } = parts
        return (
          <YStack gap="3">
            <XStack items="center" gap="3">
              <Switch
                id="sync"
                aria-label="Automatic sync"
                checked={sync}
                onCheckedChange={setSync}
                width={50}
                height={26}
                borderRadius={13}
                p={2}
                bg="color-4"
              >
                <SyncThumb {...parts} />
              </Switch>
              <Label htmlFor="sync">Automatic sync</Label>
            </XStack>
            <XStack items="center" gap="3">
              <SwitchFrame
                role="switch"
                aria-checked={false}
                aria-label="Use mobile data"
                disabled
                width={50}
                height={26}
                p={2}
                borderRadius={13}
                bg="color-3"
              >
                <SwitchThumbFrame width={22} height={22} bg="color-8" borderRadius={11} />
              </SwitchFrame>
              <Text>Mobile data is disabled</Text>
            </XStack>
            <Text>{sync ? 'Syncing on Wi-Fi' : 'Sync paused'}</Text>
          </YStack>
        )
      }}
    </DemoVariants>
  )
}
