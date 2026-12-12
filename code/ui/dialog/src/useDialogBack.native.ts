import { useEffect } from 'react'
import { BackHandler, Platform } from 'react-native'

export function useDialogBack(active: boolean, setOpen: (open: boolean) => void) {
  useEffect(() => {
    if (!active || Platform.OS !== 'android') return
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpen(false)
      return true
    })
    return () => subscription.remove()
  }, [active, setOpen])
}
