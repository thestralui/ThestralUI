import { Check, ChevronRight, Search } from '@thestralui/local-icons'
import { useState } from 'react'
import { Pressable } from '@thestralui/react-native-web'
import { ContextMenu, Menu, Text, YStack } from 'thestralui'

const row = {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '3',
  paddingInline: '2',
  paddingBlock: '2',
} as const

export function RecordMenuItems({ context = false }: { context?: boolean }) {
  const Actions = context ? ContextMenu : Menu
  const [pinned, setPinned] = useState(true)
  const [archived, setArchived] = useState(false)
  return (
    <>
      <Actions.Item {...row} textValue="Inspect record">
        <Actions.ItemTitle>Inspect record</Actions.ItemTitle>
        <Actions.ItemIcon>
          <Search size={14} />
        </Actions.ItemIcon>
      </Actions.Item>
      <Actions.Separator />
      <Actions.Item {...row} disabled textValue="Read only">
        <Actions.ItemTitle>Read only</Actions.ItemTitle>
      </Actions.Item>
      <Actions.Item {...row} destructive textValue="Remove record">
        <Actions.ItemTitle color="red-800 dark:red-200">Remove record</Actions.ItemTitle>
      </Actions.Item>
      <Actions.Sub>
        <Actions.SubTrigger {...row} key="destinations" textValue="Move to">
          <Actions.ItemTitle>Move to</Actions.ItemTitle>
          <ChevronRight size={16} />
        </Actions.SubTrigger>
        <Actions.Portal>
          <Actions.SubContent p="2" bg="background">
            <Actions.Label>Destinations</Actions.Label>
            <Actions.Item {...row} textValue="Inbox">
              <Actions.ItemTitle>Inbox</Actions.ItemTitle>
            </Actions.Item>
          </Actions.SubContent>
        </Actions.Portal>
      </Actions.Sub>
      <Actions.Separator />
      <Actions.CheckboxItem
        {...row}
        checked={pinned}
        onCheckedChange={setPinned}
        textValue="Pinned"
      >
        <Actions.ItemTitle>Pinned</Actions.ItemTitle>
        <Actions.ItemIndicator>
          <Check size={14} />
        </Actions.ItemIndicator>
      </Actions.CheckboxItem>
      <Actions.CheckboxItem
        {...row}
        checked={archived}
        onCheckedChange={setArchived}
        textValue="Archived"
      >
        <Actions.ItemTitle>Archived</Actions.ItemTitle>
        <Actions.ItemIndicator>
          <Check size={14} />
        </Actions.ItemIndicator>
      </Actions.CheckboxItem>
    </>
  )
}

// The custom native menus use touch targets without desktop hover handlers.
export function TouchRecordActions({
  pinned,
  onPinChange,
  onClose,
}: {
  pinned: boolean
  onPinChange: (pinned: boolean) => void
  onClose: () => void
}) {
  return (
    <YStack gap="2">
      <Pressable
        accessibilityRole="menuitem"
        onPress={() => {
          onPinChange(!pinned)
          onClose()
        }}
      >
        <Text p="3">{pinned ? 'Unpin record' : 'Pin record'}</Text>
      </Pressable>
      <Pressable accessibilityRole="menuitem" onPress={onClose}>
        <Text p="3">Cancel</Text>
      </Pressable>
    </YStack>
  )
}
