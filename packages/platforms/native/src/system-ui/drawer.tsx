import { useEffect, useLayoutEffect, useRef } from 'react'
import {
  BackHandler,
  DrawerLayoutAndroid,
  Modal,
  Platform,
  Pressable,
  View,
} from 'react-native'
import type { DrawerHostProps } from '@thestralui/contracts/system-ui/drawer'

function AndroidDrawer({
  children,
  panel,
  open,
  direction,
  left,
  width,
  dismissOnBackdrop,
  onOpenChange,
}: DrawerHostProps) {
  const host = useRef<React.ComponentRef<typeof DrawerLayoutAndroid>>(null)
  const requested = useRef<boolean | undefined>(undefined)
  const accepted = useRef(open)
  const frame = useRef<number | undefined>(undefined)
  useLayoutEffect(() => {
    accepted.current = open
    if (open) host.current?.openDrawer()
    else host.current?.closeDrawer()
    requested.current = open
  }, [open, left, width])
  useEffect(() => {
    if (!open) return
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onOpenChange(false)
      return true
    })
    return () => back.remove()
  }, [open, onOpenChange])
  useEffect(
    () => () => {
      if (frame.current != null) cancelAnimationFrame(frame.current)
    },
    []
  )
  function settled(next: boolean) {
    if (next === requested.current || next === accepted.current) {
      requested.current = undefined
      return
    }
    if (!next && dismissOnBackdrop) onOpenChange(false)
    // A rejected close does not necessarily cause another React render.
    if (frame.current != null) cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      if (accepted.current === next) return
      requested.current = accepted.current
      if (accepted.current) host.current?.openDrawer()
      else host.current?.closeDrawer()
    })
  }
  return (
    <DrawerLayoutAndroid
      ref={host}
      style={{ flex: 1, direction }}
      // Android resolves START and END against this view's local direction.
      drawerPosition={left === (direction === 'ltr') ? 'left' : 'right'}
      drawerWidth={width}
      drawerBackgroundColor="transparent"
      drawerLockMode={
        !open ? 'locked-closed' : dismissOnBackdrop ? 'unlocked' : 'locked-open'
      }
      onDrawerOpen={() => settled(true)}
      onDrawerClose={() => settled(false)}
      renderNavigationView={() => (
        <View style={{ flex: 1 }} accessibilityViewIsModal={open}>
          {open && panel}
        </View>
      )}
    >
      <View
        style={{ flex: 1 }}
        importantForAccessibility={open ? 'no-hide-descendants' : 'auto'}
      >
        {children}
      </View>
    </DrawerLayoutAndroid>
  )
}

export function DrawerWindow(props: DrawerHostProps) {
  if (Platform.OS === 'android') return <AndroidDrawer {...props} />
  const { children, open, panel, left, width, onOpenChange, dismissOnBackdrop, testID } =
    props
  return (
    <>
      {children}
      <Modal
        visible={open}
        transparent
        presentationStyle="overFullScreen"
        onRequestClose={() => onOpenChange(false)}
      >
        <View
          style={{
            flex: 1,
            alignItems: left ? 'flex-start' : 'flex-end',
            direction: 'ltr',
          }}
          accessibilityViewIsModal
          onAccessibilityEscape={() => onOpenChange(false)}
        >
          <Pressable
            accessible={false}
            style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,.38)' }}
            testID={testID && testID + '-backdrop'}
            onPress={() => {
              if (dismissOnBackdrop) onOpenChange(false)
            }}
          />
          <View style={{ width, flex: 1 }}>{panel}</View>
        </View>
      </Modal>
    </>
  )
}
