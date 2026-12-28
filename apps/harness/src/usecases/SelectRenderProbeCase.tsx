import { Profiler, type ProfilerOnRenderCallback } from 'react'
import { Select, Text, YStack } from 'thestralui'

declare global {
  interface Window {
    __selectRenders: { items: number; select: number }
  }
}

const recordCommit: ProfilerOnRenderCallback = (id) => {
  const totals = (window.__selectRenders ??= { items: 0, select: 0 })
  if (id === 'select') totals.select += 1
  else totals.items += 1
}

export function SelectRenderProbeCase() {
  const ids = Array.from({ length: 40 }, (_, index) => `item-${index}`)
  return (
    <YStack gap="4" p="4">
      <Text testID="probe-status">ready</Text>
      <Profiler id="select" onRender={recordCommit}>
        <Select defaultValue="item-3">
          <Select.Trigger width={200} aria-label="Profiled items" testID="probe-trigger">
            <Select.Value />
          </Select.Trigger>
          <Select.Content>
            <Select.Viewport maxHeight={240} testID="probe-viewport">
              {ids.map((id) => (
                <Profiler key={id} id={id} onRender={recordCommit}>
                  <Select.Item value={id} testID={'probe-' + id}>
                    <Select.ItemText>{id}</Select.ItemText>
                  </Select.Item>
                </Profiler>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select>
      </Profiler>
    </YStack>
  )
}
