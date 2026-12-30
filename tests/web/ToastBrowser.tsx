import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Dismissable } from 'thestralui/unstyled'
import {
  Toast,
  toast,
  useToasts,
  type ToastT,
} from '@thestralui/ui/components/overlays/toast/index'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { useAnimatedDragGesture } from '@thestralui/ui/behaviors/gestures/use-animated-drag-gesture'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('main')))
export const events: string[] = []
export const notices: BrowserNotification[] = []
export let speed: number | undefined
let unavailable = false

// Exercise the browser delivery interface without asking for desktop permission
// or emitting an operating system notification during a test.
class BrowserNotification extends EventTarget {
  static permission = 'granted'
  closed = false
  onclose: ((event: Event) => void) | null = null
  constructor(
    readonly title: string,
    readonly options: NotificationOptions
  ) {
    super()
    if (unavailable) throw new TypeError('This browser requires a service worker')
    notices.push(this)
  }
  close() {
    if (this.closed) return
    this.closed = true
    const event = new Event('close')
    this.dispatchEvent(event)
    this.onclose?.(event)
  }
}
Object.defineProperty(window, 'Notification', {
  value: BrowserNotification,
  configurable: true,
})

function Status({ id }: { id: string }) {
  const { expanded } = useToasts()
  return <output id={id} data-open={expanded} />
}
function DragProbe() {
  const { gestureHandlers } = useAnimatedDragGesture({
    direction: 'right',
    threshold: 20,
    onDragMove: () => {},
    onDismiss: (_direction, velocity) => {
      speed = velocity
    },
    onCancel: () => {},
  })
  return (
    <div id="drag" style={{ width: 200, height: 60 }} {...gestureHandlers}>
      Swipe
    </div>
  )
}
export type Settings = {
  native?: boolean
  throws?: boolean
  overlay?: boolean
  second?: boolean
  duration?: number
  scaled?: boolean
  expanded?: boolean
}

export function render({
  native = false,
  throws = false,
  overlay = false,
  second = false,
  duration = Infinity,
  scaled = false,
  expanded = false,
}: Settings = {}) {
  unavailable = throws
  const list = (id: string) => (
    <Toast
      toasterId={id}
      native={native}
      reducedMotion
      duration={duration}
      expand={expanded}
      gap={14}
      notificationOptions={{ lang: 'en' }}
    >
      <Status id={'state-' + id} />
      <Toast.Viewport id={id} portalToRoot={false} width={356} offset={24}>
        <Toast.List
          renderItem={({ toast: note, index }) => (
            <Toast.Item
              id={'item-' + note.id}
              toast={note}
              index={index}
              height={60}
              backgroundColor="background"
            >
              <span>{typeof note.title === 'string' ? note.title : 'Custom'}</span>
              {typeof note.description !== 'function' && note.description}
              {note.action && (
                <button type="button" tabIndex={0}>
                  {note.action.label}
                </button>
              )}
            </Toast.Item>
          )}
        />
      </Toast.Viewport>
    </Toast>
  )
  const cards = (
    <div
      style={
        scaled
          ? { transform: 'scale(0.5)', transformOrigin: 'top left', height: 440 }
          : undefined
      }
    >
      {list('primary')}
      {second && list('secondary')}
    </div>
  )
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <input id="editor" />
        <DragProbe />
        {overlay ? (
          <Dismissable onDismiss={() => events.push('overlay')}>{cards}</Dismissable>
        ) : (
          cards
        )}
      </ThestralUIProvider>
    )
  )
}
export function publish(id = 'one', options: Partial<ToastT> = {}) {
  flushSync(() => {
    toast('Notice ' + id, {
      id,
      toasterId: 'primary',
      onDismiss: () => events.push('dismiss-' + id),
      onAutoClose: () => events.push('timeout-' + id),
      ...options,
    })
  })
}
export function rich() {
  publish('rich', { description: <strong id="rich">Delivery details</strong> })
}
export function dismiss(id: string) {
  toast.dismiss(id)
}
export function unmount() {
  root.unmount()
}
