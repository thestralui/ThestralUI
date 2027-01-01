import { useState } from 'react'
import { Button, Dialog, Text } from 'thestralui'
import { CommandPalette } from 'thestralui/command-palette'
import { DemoFrame } from '../families/DemoFrame'

export function CommandPaletteCase() {
  const [count, setCount] = useState(0)
  const [system, setSystem] = useState(false)
  const commands = [
    {
      value: 'archive',
      label: 'Archive project',
      disabled: true,
      run: () => setCount(-1),
    },
    {
      value: 'new',
      label: 'New task',
      testID: 'new-task',
      keywords: ['add'],
      run: () => setCount((n) => n + 1),
    },
  ]
  return (
    <DemoFrame maxWidth={480} gap={16}>
      <CommandPalette
        label={system ? 'Quick actions' : 'Project actions'}
        testID={system ? 'quick' : 'actions'}
        native={system}
        commands={commands}
      />
      <Text testID="task-count">{'Tasks ' + count}</Text>
      <Button testID="switch-look" onPress={() => setSystem(!system)}>
        {system ? 'Shared look' : 'System look'}
      </Button>
      <Dialog modal>
        <Dialog.Trigger asChild>
          <Button>Help</Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content>
            <Dialog.Title>Keyboard shortcuts</Dialog.Title>
            <Dialog.Close asChild>
              <Button>Done</Button>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </DemoFrame>
  )
}
