import { useState } from 'react'
import { Button, Dialog, Text } from 'thestralui'
import { CommandPalette } from 'thestralui/command-palette'
import { MessageProvider } from 'thestralui/styling'
import { DemoFrame } from '../families/DemoFrame'

export function CommandPaletteCase() {
  const [count, setCount] = useState(0)
  const [system, setSystem] = useState(false)
  const [rtl, setRTL] = useState(false)
  const sharedLook = rtl ? 'استخدام المظهر المشترك' : 'Use shared look'
  const systemLook = rtl ? 'استخدام مظهر النظام' : 'Use system look'
  const commands = [
    {
      value: 'new',
      label: rtl ? 'مهمة جديدة' : 'New task',
      section: rtl ? 'المشروع' : 'Project',
      testID: 'new-task',
      keywords: ['add', '1'],
      shortcut: '1 ↵',
      run: () => setCount((n) => n + 1),
    },
    {
      value: 'archive',
      label: rtl ? 'أرشفة المشروع' : 'Archive project',
      section: rtl ? 'المشروع' : 'Project',
      disabled: true,
      run: () => setCount(-1),
    },
    {
      value: 'look',
      label: system ? sharedLook : systemLook,
      section: rtl ? 'المظهر' : 'Appearance',
      keywords: ['2'],
      shortcut: '2 ↵',
      run: () => setSystem((current) => !current),
    },
  ]
  return (
    <DemoFrame maxWidth={480} gap={16}>
      <MessageProvider messages={{ 'dialog.close': rtl ? 'إغلاق' : 'Close' }}>
        <CommandPalette
          direction={rtl ? 'rtl' : 'ltr'}
          label={rtl ? 'إجراءات المشروع' : system ? 'Quick actions' : 'Project actions'}
          placeholder={rtl ? 'ابحث عن إجراء' : 'Search actions'}
          testID={system ? 'quick' : 'actions'}
          native={system}
          commands={commands}
        />
      </MessageProvider>
      <Text testID="task-count">{'Tasks ' + count}</Text>
      <Button testID="switch-look" onPress={() => setSystem(!system)}>
        {system ? 'Shared look' : 'System look'}
      </Button>
      <Button testID="palette-direction" onPress={() => setRTL(!rtl)}>
        {rtl ? 'Left to right' : 'Right to left'}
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
