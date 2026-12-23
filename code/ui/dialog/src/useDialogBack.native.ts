import { useEffect } from 'react'
import { getNativeCapabilities } from '@thestralui/constants'
import { BackHandler } from 'react-native'

export function useDialogBack(
  active: boolean,
  setOpen: (open: boolean) => void,
  cancelable = true
) {
  useEffect(() => {
    if (!active || getNativeCapabilities().platform !== 'android') return
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (cancelable) setOpen(false)
      return true
    })
    return () => subscription.remove()
  }, [active, setOpen, cancelable])
}
