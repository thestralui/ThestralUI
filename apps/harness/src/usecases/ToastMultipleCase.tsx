import {
  AlertTriangle,
  CircleCheck,
  CircleX,
  Info,
  LoaderCircle,
} from '@thestralui/local-icons'
import { useState, type ReactNode } from 'react'
import {
  Button,
  H4,
  ScrollView,
  Separator,
  Text,
  Theme,
  Toast,
  toast,
  useToastItem,
  type ToastPosition,
  type ToastT,
  XStack,
  YStack,
} from 'thestralui'

const corners: ToastPosition[] = [
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
]

const icons = {
  info: (
    <Theme name="blue">
      <Info color="color" size={18} />
    </Theme>
  ),
  warning: (
    <Theme name="yellow">
      <AlertTriangle color="color" size={18} />
    </Theme>
  ),
  error: (
    <Theme name="red">
      <CircleX color="color" size={18} />
    </Theme>
  ),
  success: (
    <Theme name="green">
      <CircleCheck color="color" size={18} />
    </Theme>
  ),
  loading: <LoaderCircle color="color-11" size={18} />,
}

function submit(rejectRequest: boolean) {
  const request = new Promise<void>((resolve, reject) => {
    setTimeout(() => {
      if (rejectRequest) reject(new Error('Network error'))
      else resolve()
    }, 2000)
  })
  toast.promise(request, {
    loading: rejectRequest ? 'Connecting to server...' : 'Saving changes...',
    success: rejectRequest ? 'Connected!' : 'Changes saved successfully!',
    error: (reason: Error) =>
      rejectRequest ? `Failed: ${reason.message}` : 'Failed to save changes',
  })
}

function stackNotifications() {
  toast.success('First toast')
  setTimeout(() => toast.info('Second toast'), 200)
  setTimeout(() => toast.warning('Third toast'), 400)
  setTimeout(() => toast.error('Fourth toast'), 600)
}

function updateNotification() {
  const id = toast.loading('Processing...')
  setTimeout(() => toast.success('Done!', { id }), 2000)
}

function upload(succeeded: boolean) {
  if (succeeded) {
    toast.success('File uploaded', {
      description: 'Your file has been uploaded to the cloud.',
    })
  } else {
    toast.error('Upload failed', {
      duration: 10000,
      description: 'Please check your internet connection and try again.',
    })
  }
}

function showAction(confirm: boolean) {
  if (confirm) {
    toast('Are you sure?', {
      action: { label: 'Confirm', onClick: () => console.log('Confirmed') },
      cancel: { label: 'Cancel', onClick: () => console.log('Cancelled') },
    })
  } else {
    toast('New message received', {
      action: { label: 'View', onClick: () => console.log('View clicked') },
    })
  }
}

const examples = [
  {
    title: 'Toast Types',
    controls: (
      <>
        <Button testID="toast-default" onPress={() => toast('This is a default toast')}>
          Default
        </Button>
        <Button
          testID="toast-success"
          theme="green"
          onPress={() => toast.success('Operation completed successfully!')}
        >
          Success
        </Button>
        <Button
          testID="toast-error"
          theme="red"
          onPress={() => toast.error('Something went wrong')}
        >
          Error
        </Button>
        <Button
          testID="toast-warning"
          theme="yellow"
          onPress={() => toast.warning('Please review before continuing')}
        >
          Warning
        </Button>
        <Button
          testID="toast-info"
          theme="blue"
          onPress={() => toast.info('Here is some information')}
        >
          Info
        </Button>
        <Button testID="toast-loading" onPress={() => toast.loading('Loading data...')}>
          Loading
        </Button>
      </>
    ),
  },
  {
    title: 'With Description',
    controls: (
      <>
        <Button testID="toast-with-desc" onPress={() => upload(true)}>
          With Description
        </Button>
        <Button onPress={() => upload(false)}>Long Duration (10s)</Button>
      </>
    ),
  },
  {
    title: 'Promise Toast',
    controls: (
      <>
        <Button testID="toast-promise-success" onPress={() => submit(false)}>
          Promise (Success)
        </Button>
        <Button testID="toast-promise-error" onPress={() => submit(true)}>
          Promise (Error)
        </Button>
      </>
    ),
  },
  {
    title: 'With Actions',
    controls: (
      <>
        <Button testID="toast-action" onPress={() => showAction(false)}>
          With Action
        </Button>
        <Button onPress={() => showAction(true)}>With Action + Cancel</Button>
      </>
    ),
  },
  {
    title: 'Multiple Toasts',
    controls: (
      <>
        <Button testID="toast-multiple" onPress={stackNotifications}>
          Show 4 Toasts
        </Button>
        <Button testID="toast-dismiss-all" onPress={() => toast.dismiss()}>
          Dismiss All
        </Button>
      </>
    ),
  },
  {
    title: 'Manual Control',
    controls: (
      <Button testID="toast-update" onPress={updateNotification}>
        Update Toast
      </Button>
    ),
  },
]

function content(value: ToastT['title']): ReactNode {
  return typeof value === 'function' ? value() : value
}

function Notification({ closeButton }: { closeButton: boolean }) {
  const { toast: item, handleClose } = useToastItem()
  return (
    <XStack gap="3" alignItems="flex-start">
      <Toast.Icon />
      <YStack flex={1} gap="1">
        <Toast.Title>{content(item.title)}</Toast.Title>
        {item.description && (
          <Toast.Description>{content(item.description)}</Toast.Description>
        )}
        {(item.action || item.cancel) && (
          <XStack gap="2">
            {[item.action, item.cancel].map(
              (action) =>
                action && (
                  <Toast.Action
                    key={action.label}
                    onPress={(event) => {
                      action.onClick?.(event as unknown as React.MouseEvent)
                      if (action === item.cancel || !event.defaultPrevented) handleClose()
                    }}
                  >
                    <Text>{action.label}</Text>
                  </Toast.Action>
                )
            )}
          </XStack>
        )}
      </YStack>
      {closeButton && <Toast.Close testID="toast-close" />}
    </XStack>
  )
}

function SelectionButton({
  pressed,
  size,
  onPress,
  children,
}: {
  pressed: boolean
  size?: 'sm'
  onPress: () => void
  children: ReactNode
}) {
  return (
    <Button
      size={size}
      aria-pressed={pressed}
      theme={pressed ? 'inverse' : undefined}
      onPress={onPress}
    >
      {children}
    </Button>
  )
}

export function ToastMultipleCase() {
  const [position, move] = useState<ToastPosition>('bottom-right')
  const [showClose, toggleClose] = useState(true)
  const [expanded, toggleExpand] = useState(false)
  const [native, toggleNative] = useState(false)
  const options = [
    { label: 'Close Button', enabled: showClose, set: toggleClose },
    { label: 'Always Expand', enabled: expanded, set: toggleExpand },
    { label: 'Native Toast', enabled: native, set: toggleNative },
  ]

  return (
    <Toast
      position={position}
      icons={icons}
      visibleToasts={4}
      gap={12}
      native={native}
      expand={expanded}
      closeButton={showClose}
    >
      <XStack flex={1} flexDirection="max-md:column">
        <ScrollView flex={1} minWidth={0} minHeight={0}>
          <YStack gap="4" padding="4">
            <H4>Toast List - Composable v2 API</H4>
            <Text fontWeight="600">Position</Text>
            <XStack gap="2" flexWrap="wrap">
              {corners.map((corner) => (
                <SelectionButton
                  key={corner}
                  size="sm"
                  pressed={corner === position}
                  onPress={() => move(corner)}
                >
                  {corner}
                </SelectionButton>
              ))}
            </XStack>
            <XStack gap="2" flexWrap="wrap">
              {options.map(({ label, enabled, set }) => (
                <SelectionButton
                  key={label}
                  pressed={enabled}
                  onPress={() => set(!enabled)}
                >
                  {label}: {enabled ? 'On' : 'Off'}
                </SelectionButton>
              ))}
            </XStack>
            {examples.map(({ title, controls }) => (
              <YStack key={title} gap="2">
                <Separator />
                <Text fontWeight="600">{title}</Text>
                <XStack gap="2" flexWrap="wrap">
                  {controls}
                </XStack>
              </YStack>
            ))}
          </YStack>
        </ScrollView>
        <YStack
          position="relative"
          width="50% max-md:100%"
          height="100% max-md:35%"
          backgroundColor="background"
          borderColor="border-color"
          borderWidth={1}
        >
          <Toast.Viewport portalToRoot={false} position="absolute" maxWidth="85%">
            <Toast.List
              renderItem={({ toast: item, index }) => (
                <Toast.Item index={index} toast={item} testID={`toast-item-${index}`}>
                  <Notification closeButton={showClose} />
                </Toast.Item>
              )}
            />
          </Toast.Viewport>
        </YStack>
      </XStack>
    </Toast>
  )
}
