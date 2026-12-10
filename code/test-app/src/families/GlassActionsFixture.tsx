import {
  SystemFilterChip,
  ContextMenu,
  EditMenu,
  PopUpButton,
  PullDownButton,
  SelectableText,
  ActionPresentationProvider,
  useActionPresentation,
} from '@thestralui/glass/action'
import {
  SystemWindowTint,
  CardInteraction,
  CommandScope,
  SwipeActionRow,
} from '@thestralui/glass/native'
import { useState } from 'react'
import { Button, Paragraph, YStack } from 'thestralui'

function TripActions() {
  const { alert } = useActionPresentation()
  const [period, setPeriod] = useState('day')
  const [saved, setSaved] = useState(false)
  const toggle = () => setSaved((previous) => !previous)
  const savedLabel = saved ? 'Remove bookmark' : 'Bookmark stop'
  const items = [{ id: 'save', title: savedLabel, onPress: toggle }]
  const details = () => {
    void alert({
      title: 'Station details',
      message: 'The east entrance is step-free.',
      actions: [{ id: 'close', title: 'Close' }],
    })
  }
  return (
    <CommandScope
      commands={[{ id: 'bookmark', key: 'b', title: savedLabel, onPress: toggle }]}
    >
      <SystemWindowTint />
      <YStack gap="3">
        <PopUpButton
          value={period}
          options={[
            { value: 'day', title: 'Day route' },
            { value: 'night', title: 'Night route' },
          ]}
          onValueChange={setPeriod}
        />
        <PullDownButton title="Stop actions" items={items} />
        <SystemFilterChip title={saved ? 'Bookmarked' : 'All stops'} onPress={toggle} />
        <CardInteraction value="station">
          <ContextMenu items={items}>
            <Paragraph>Central station</Paragraph>
          </ContextMenu>
        </CardInteraction>
        <EditMenu items={items} selectedText="Platform 3">
          <SelectableText>Platform 3</SelectableText>
        </EditMenu>
        <SwipeActionRow
          label="Station details"
          action={items[0]}
          onOpen={details}
          fallback={(open) => <Button onPress={open}>Station details</Button>}
        >
          <Paragraph>Station details</Paragraph>
        </SwipeActionRow>
      </YStack>
    </CommandScope>
  )
}

export function GlassActionsFixture() {
  return (
    <ActionPresentationProvider>
      <TripActions />
    </ActionPresentationProvider>
  )
}
