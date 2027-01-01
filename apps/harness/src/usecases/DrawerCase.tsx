import { useState } from 'react'
import { Button, Text, YStack } from 'thestralui'
import { Drawer } from 'thestralui/drawer'
import { MessageProvider } from 'thestralui/styling'
import { DrawerFixture } from '../families/DrawerFixture'

export function DrawerCase() {
  const [open, setOpen] = useState(false)
  const [side, setSide] = useState<'start' | 'end'>('end')
  const [editing, setEditing] = useState(false)
  const [warning, setWarning] = useState(false)
  return (
    <MessageProvider
      messages={{ 'drawer.open': 'فتح {label}', 'drawer.close': 'إغلاق {label}' }}
    >
      <Drawer
        native
        testID="drawer-system"
        direction="rtl"
        label="المسارات المحفوظة"
        style={{ height: '100%', width: '100%' }}
        side={side}
        open={open}
        onOpenChange={(next) => {
          if (!next && editing) setWarning(true)
          else setOpen(next)
        }}
        renderPanel={() => (
          <YStack gap={12}>
            <Text>المتحف</Text>
            {!editing && <Text>المدينة القديمة</Text>}
            {editing ? (
              <>
                {warning && <Text testID="drawer-warning">هل تريد إلغاء التعديلات؟</Text>}
                <Button
                  testID="drawer-discard"
                  onPress={() => {
                    setEditing(false)
                    setWarning(false)
                    setOpen(false)
                  }}
                >
                  إلغاء التعديلات
                </Button>
              </>
            ) : (
              <Button testID="drawer-edit" onPress={() => setEditing(true)}>
                إزالة المدينة القديمة
              </Button>
            )}
          </YStack>
        )}
      >
        <MessageProvider
          messages={{ 'drawer.open': 'Open {label}', 'drawer.close': 'Close {label}' }}
        >
          <YStack direction="ltr" width="100%" maxWidth={440} padding={16} gap={8}>
            <DrawerFixture />
            <Button
              testID="drawer-switch"
              onPress={() => setSide(side === 'end' ? 'start' : 'end')}
            >
              {side === 'end'
                ? 'Show saved routes on right'
                : 'Show saved routes on left'}
            </Button>
          </YStack>
        </MessageProvider>
      </Drawer>
    </MessageProvider>
  )
}
