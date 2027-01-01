import { isWeb } from 'thestralui/styling'
import { useState, type FormEvent } from 'react'
import { Adapt, Button, Select, Sheet, Text, YStack } from 'thestralui'
import { sheetReadings } from '../components/sheetReadings'

const options = [
  ['red-delicious', 'Red Delicious'],
  ['blueberry', 'Blue Berry'],
  ['green-pear', 'Green Pear'],
] as const
type Kind = 'adapt' | 'floating' | 'native' | 'inline'

function Sample({ kind }: { kind: Kind }) {
  const prefix = `multiple-${kind}`
  const name = `${kind}-fruit`
  const formId = `${prefix}-form`
  const [values, setValues] = useState<string[]>([])
  const [open, setOpen] = useState(false)
  const [submitted, submit] = useState<string[]>([])
  const [events, setEvents] = useState({ value: '', open: '', active: '', count: 0 })
  const items = options.map(([value, label]) => (
    <Select.Item
      key={value}
      value={value}
      testID={`${prefix}-${value}`}
      textValue={label}
    >
      <Select.ItemText>{label}</Select.ItemText>
      <Select.ItemIndicator testID={`${prefix}-${value}-indicator`} />
    </Select.Item>
  ))
  const status = sheetReadings(
    kind === 'adapt' && open,
    <Text testID={`${prefix}-value`}>{JSON.stringify(values)}</Text>
  )
  const select = (
    <Select
      multiple
      native={kind === 'native' ? 'web' : undefined}
      name={isWeb ? name : undefined}
      form={kind === 'floating' || kind === 'native' ? formId : undefined}
      open={kind === 'native' ? undefined : open}
      value={values}
      onActiveChange={(_, info) =>
        setEvents((e) => ({ ...e, active: `${info.reason}:${info.index}` }))
      }
      onOpenChange={(next, info) => {
        setOpen(next)
        setEvents((e) => ({ ...e, open: info.reason, count: e.count + 1 }))
      }}
      onValueChange={(next, info) => {
        setValues(next)
        setEvents((e) => ({ ...e, value: info.reason }))
      }}
    >
      <Select.Trigger
        testID={`${prefix}-trigger`}
        width={260}
        aria-label={`${kind} fruits`}
      >
        {kind !== 'native' && (
          <>
            <Select.Value placeholder="Choose fruits" />
            <Select.Icon />
          </>
        )}
      </Select.Trigger>
      {kind === 'adapt' && (
        <Adapt when>
          <Sheet modal snapPoints={[70]} dismissOnSnapToBottom zIndex={250000}>
            <Sheet.Overlay testID="multiple-adapt-overlay" bg="shadow-6">
              {status.overlay}
            </Sheet.Overlay>
            <Sheet.Handle testID="multiple-adapt-handle" />
            <Sheet.Container testID="multiple-adapt-sheet">
              <Sheet.Background />
              <Sheet.ScrollView>
                <Adapt.Contents />
              </Sheet.ScrollView>
            </Sheet.Container>
          </Sheet>
        </Adapt>
      )}
      {kind === 'native' ? (
        <Select.Group testID="multiple-native-control" aria-label="Fruits">
          {items}
        </Select.Group>
      ) : (
        <Select.Content>
          <Select.Viewport minWidth={260} testID={`${prefix}-viewport`}>
            {items}
          </Select.Viewport>
        </Select.Content>
      )}
    </Select>
  )
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const capture = () => submit(new FormData(form).getAll(name).map(String))
    if (kind === 'native') requestAnimationFrame(capture)
    else capture()
  }
  return (
    <YStack gap="2">
      {kind !== 'adapt' || !isWeb ? select : null}
      {kind === 'floating' && (
        <Select name="single-fruit" form={formId} value="blueberry" />
      )}
      {isWeb && (
        <form id={formId} data-testid={formId} onSubmit={onSubmit}>
          {kind === 'adapt' && select}
          <button
            className="fixture-control"
            style={kind === 'adapt' ? { minHeight: 24 } : undefined}
            type="submit"
            data-testid={`${prefix}-submit`}
          >
            Submit
          </button>
        </form>
      )}
      {status.screen}
      <Text testID={`${prefix}-form-data`}>{JSON.stringify(submitted)}</Text>
      {kind !== 'native' && <Text testID={`${prefix}-open`}>{String(open)}</Text>}
      {(kind === 'native' || kind === 'floating') && (
        <Text testID={`${prefix}-value-reason`}>{events.value}</Text>
      )}
      {kind === 'floating' && (
        <>
          <Text testID="multiple-floating-open-count">{events.count}</Text>
          <Text testID="multiple-floating-active-reason">{events.active}</Text>
          <Text testID="multiple-floating-open-reason">{events.open}</Text>
        </>
      )}
      {kind === 'inline' && (
        <Button testID="multiple-inline-close" onPress={() => setOpen(false)}>
          Close
        </Button>
      )}
    </YStack>
  )
}

export function SelectMultipleCase() {
  const kinds: Kind[] = isWeb ? ['floating', 'native', 'adapt'] : ['adapt', 'inline']
  return (
    <YStack padding="4" gap="3">
      {kinds.map((kind) => (
        <Sample key={kind} kind={kind} />
      ))}
    </YStack>
  )
}
