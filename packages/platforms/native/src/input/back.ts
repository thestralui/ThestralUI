import { useEffect } from 'react'
import { isAndroid } from '../environment/constants'
import { BackHandler } from 'react-native'

export function useDialogBack(
  active: boolean,
  setOpen: (open: boolean) => void,
  cancelable = true
) {
  useEffect(() => {
    if (!active || !isAndroid) return
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (cancelable) setOpen(false)
      return true
    })
    return () => subscription.remove()
  }, [active, setOpen, cancelable])
}
