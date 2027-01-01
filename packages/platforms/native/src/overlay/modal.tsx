import { useState, type ComponentType, type ReactNode, type ReactElement } from 'react'
import { getWindowSize } from '../environment/viewport'

type ModalProps = {
  transparent: true
  statusBarTranslucent: true
  navigationBarTranslucent: true
  visible: true
  onRequestClose(): void
  onShow(): void
}

type WindowOptions = {
  modal: boolean
  retained: boolean
  open: boolean
  readerHidden: boolean
  dismiss(): void
}

type Viewport = { width: number; height: number }

export function createPortalWindow(
  native: {
    useColorScheme(): string | null | undefined
    StatusBar: ComponentType<{
      barStyle?: 'auto' | 'light-content' | 'dark-content' | 'default'
    }>
  },
  RetainedWindow: ComponentType<Record<string, unknown>>,
  useThemeScheme: () => string | undefined | null
) {
  // React Native gives an Android modal its own window. Apply surface contrast
  // once that window exists and pop the entry when the modal closes.
  function ModalStatusBar() {
    const deviceScheme = native.useColorScheme()
    const scheme = useThemeScheme() ?? deviceScheme
    return (
      <native.StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
    )
  }

  return function usePortalWindow({
    modal,
    retained,
    open,
    readerHidden,
    dismiss,
  }: WindowOptions) {
    const [shown, setShown] = useState(false)
    const [viewport, setViewport] = useState<Viewport>()
    // A mounted portal needs a new onShow for every window.
    if (!open && shown) setShown(false)
    if (!retained && !(modal && 'Modal' in native)) return

    return (
      content: ReactNode,
      renderModal: (
        props: ModalProps,
        status: ReactNode,
        children: ReactNode
      ) => ReactElement
    ) => {
      if (retained) {
        // The dialog fills a window, even when its trigger lives in a short row.
        // Measuring that row first makes a sheet finish opening at the wrong snap.
        const { width, height } = viewport ?? getWindowSize()
        return (
          <RetainedWindow
            open={open}
            readerHidden={!open || readerHidden}
            style={{ position: 'absolute', width, height }}
            pointerEvents="box-none"
            onViewport={({ nativeEvent }: { nativeEvent: Viewport }) => {
              setViewport({ width: nativeEvent.width, height: nativeEvent.height })
              setShown(true)
            }}
            onRequestClose={dismiss}
          >
            {shown && open && <ModalStatusBar />}
            {content}
          </RetainedWindow>
        )
      }
      return open
        ? renderModal(
            {
              transparent: true,
              statusBarTranslucent: true,
              navigationBarTranslucent: true,
              visible: true,
              onRequestClose: dismiss,
              onShow: () => setShown(true),
            },
            shown && <ModalStatusBar />,
            content
          )
        : null
    }
  }
}
