import { FocusScope } from '@thestralui/focus-scope'
import {
  createContext,
  useContext,
  useReducer,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import {
  Button,
  H2,
  Input,
  Paragraph,
  ScrollView,
  Sheet,
  Text,
  XStack,
  YStack,
  isWeb,
  useIsomorphicLayoutEffect,
} from 'thestralui'

function mailbox() {
  let current: ReactNode = null
  const watchers = new Set<() => void>()
  return {
    write: (value: ReactNode) => {
      current = value
    },
    read: () => current,
    listen: (watch: () => void) => {
      watchers.add(watch)
      return () => {
        watchers.delete(watch)
      }
    },
    flush: () => {
      for (const watch of watchers) watch()
    },
  }
}
const Channel = createContext<ReturnType<typeof mailbox> | null>(null)
const Parent = createContext('missing-dialog-context')
const Wrapper = createContext('missing-portal-context')
const Destination = createContext('missing-target-context')

function Slot({ children }: { children: ReactNode }) {
  const [channel] = useState(mailbox)
  return <Channel.Provider value={channel}>{children}</Channel.Provider>
}
function useChannel() {
  const channel = useContext(Channel)
  if (!channel) throw new Error('Slot provider required')
  return channel
}
function Outlet() {
  const { listen, read } = useChannel()
  return <>{useSyncExternalStore(listen, read, read)}</>
}
function Publish({ move = true, children }: { move?: boolean; children: ReactNode }) {
  const channel = useChannel()
  // Make this render's element available to the target and notify observers after commit.
  channel.write(move ? children : null)
  useIsomorphicLayoutEffect(channel.flush)
  useIsomorphicLayoutEffect(
    () => () => {
      if (channel.read() !== null) {
        channel.write(null)
        channel.flush()
      }
    },
    [channel]
  )
  return move ? null : <>{children}</>
}

let liveMounts = 0
let counterMounts = 0
const title = 'adapt-live-slot-title'
const description = 'adapt-live-slot-description'
function useContextReport() {
  const parent = useContext(Parent)
  const wrapper = useContext(Wrapper)
  const target = useContext(Destination)
  return `dialog-context: ${parent}; portal-context: ${wrapper}; target-context: ${target}`
}
const plusOne = (n: number) => n + 1

function InteractionFields({ sheet = false }: { sheet?: boolean }) {
  const [value, edit] = useState('')
  const [presses, press] = useReducer(plusOne, 0)
  const id = sheet ? 'sheet-live-slot' : 'live-slot'
  const prefix = sheet ? 'sheet ' : ''
  const inputLabel = sheet ? 'No portal sheet input' : 'Live slot focus input'
  const buttonLabel = isWeb
    ? 'Record press'
    : sheet
      ? 'No portal sheet button'
      : 'Live slot next focus'
  return (
    <>
      <Input
        testID={sheet ? 'sheet-live-slot-input' : 'live-slot-focus-input'}
        aria-label={inputLabel}
        accessibilityLabel={inputLabel}
        autoFocus={!sheet && isWeb}
        value={value}
        onChangeText={edit}
      />
      <Button
        testID={sheet ? 'sheet-live-slot-button' : 'live-slot-focus-next'}
        aria-label={buttonLabel}
        accessibilityLabel={buttonLabel}
        onPress={press}
      >
        Record press
      </Button>
      <Text testID={`${id}-typed-value`}>
        {prefix}typed: {value || 'empty'}
      </Text>
      <Text testID={`${id}-press-count`}>
        {prefix}press-count: {presses}
      </Text>
    </>
  )
}
function DialogFields({ revision }: { revision: number }) {
  const [instance] = useState(() => ++liveMounts)
  const contexts = useContextReport()
  return (
    <FocusScope enabled={isWeb} trapped={isWeb} loop focusOnIdle={16}>
      <YStack
        gap="3"
        p="3"
        testID="live-slot-content"
        role={isWeb ? 'dialog' : undefined}
        aria-modal={isWeb || undefined}
        aria-labelledby={isWeb ? title : undefined}
        aria-describedby={isWeb ? description : undefined}
        accessibilityLabel="Live slot spike panel"
        accessibilityHint="Published controls"
      >
        <H2 size="5" testID="live-slot-title" id={title}>
          Live slot spike panel
        </H2>
        <Paragraph testID="live-slot-description" id={description}>
          Focus cycles between the two controls.
        </Paragraph>
        <Text testID="live-slot-context">
          {contexts}; revision: {revision}
        </Text>
        <Text testID="live-slot-instance">live-slot instance: {instance}</Text>
        <InteractionFields />
      </YStack>
    </FocusScope>
  )
}
function SheetFields() {
  const contexts = useContextReport()
  return (
    <YStack
      testID="sheet-live-slot-content"
      accessibilityLabel="No portal sheet live slot panel"
      accessibilityHint="Published sheet controls"
      p="3"
      gap="3"
    >
      <Text testID="sheet-live-slot-context">
        {contexts}; target: no-portal-inline-sheet
      </Text>
      <InteractionFields sheet />
    </YStack>
  )
}
function TouchTarget() {
  return (
    <Slot>
      <Parent.Provider value="sheet-dialog-parent-ok">
        {/* The wrapped context and controls need 341 pt including the frame
            padding. The sheet gets 72% of the target's inner height. */}
        <YStack
          height={500}
          p="3"
          testID="sheet-live-slot-target"
          data-sheet-slot-target="true"
        >
          <Sheet
            open
            modal={false}
            disableDrag
            snapPoints={[72]}
            dismissOnSnapToBottom={false}
          >
            <Sheet.Container
              p="4"
              gap="3"
              testID="sheet-live-slot-frame"
              data-sheet-live-slot-frame="no-portal-inline-sheet"
            >
              <Sheet.Background bg="background" />
              <Destination.Provider value="sheet-target-ok">
                <Outlet />
              </Destination.Provider>
            </Sheet.Container>
          </Sheet>
        </YStack>
        <YStack p="3" testID="sheet-live-slot-source" data-sheet-slot-source="true">
          <Publish>
            <Wrapper.Provider value="sheet-portal-wrapper-ok">
              <SheetFields />
            </Wrapper.Provider>
          </Publish>
        </YStack>
      </Parent.Provider>
    </Slot>
  )
}

function Counter() {
  const [mount] = useState(() => ++counterMounts)
  const [count, increment] = useReducer(plusOne, 0)
  return (
    <YStack gap="2" testID="slot-state-content">
      <Text testID="slot-state-count">slot count: {count}</Text>
      <Text testID="slot-state-instance">slot instance: {mount}</Text>
      <Button testID="slot-state-increment" onPress={increment}>
        Increment
      </Button>
    </YStack>
  )
}
const observations = [
  ['before', 'v2 instance: 1'],
  ['adapted', 'v2 instance: 3'],
  ['count-after-adapt', 'v2 count: 0'],
  ['count-after-return', 'v2 count: 0'],
] as const
function CounterSample() {
  const [move, toggle] = useReducer((on: boolean) => !on, false)
  return (
    <YStack gap="3">
      <Button testID="slot-state-toggle" onPress={toggle}>
        {move ? 'Return counter' : 'Move counter'}
      </Button>
      <XStack flexWrap="wrap" gap="4">
        <YStack testID="v2-measured-baseline-panel" flex={1} minW={140} p="3">
          {observations.map(([key, text]) => (
            <Text key={key} testID={`v2-measured-${key}`}>
              {text}
            </Text>
          ))}
        </YStack>
        <YStack testID="slot-state-panel" flex={1} minW={140} p="3">
          <Slot>
            <YStack testID="slot-state-target" data-state-target="slot-target">
              <Outlet />
            </YStack>
            <YStack testID="slot-state-source" data-state-source="slot-source">
              <Publish move={move}>
                <Counter />
              </Publish>
            </YStack>
          </Slot>
        </YStack>
      </XStack>
    </YStack>
  )
}

export function AdaptLiveSlotSpikeCase() {
  const [move, toggle] = useReducer((on: boolean) => !on, true)
  const [revision, advance] = useReducer(plusOne, 0)
  return (
    <ScrollView testID="adapt-live-slot-scroll" flex={1}>
      <YStack maxW={760} gap="5" padding="4">
        <XStack gap="3" flexWrap="wrap">
          <Button testID="live-slot-toggle" onPress={toggle}>
            {move ? 'Use source' : 'Use target'}
          </Button>
          <Button testID="live-slot-update-prop" onPress={advance}>
            Advance revision
          </Button>
        </XStack>
        <Slot>
          <Parent.Provider value="dialog-parent-ok">
            <YStack testID="live-slot-target" data-slot-target="true" p="3">
              <Destination.Provider value="target-context-ok">
                <Outlet />
              </Destination.Provider>
            </YStack>
            <YStack testID="live-slot-source" data-slot-source="true" p="3">
              <Publish move={move}>
                <Wrapper.Provider value="portal-wrapper-ok">
                  <DialogFields revision={revision} />
                </Wrapper.Provider>
              </Publish>
            </YStack>
          </Parent.Provider>
        </Slot>
        <CounterSample />
        {!isWeb && <TouchTarget />}
      </YStack>
    </ScrollView>
  )
}
