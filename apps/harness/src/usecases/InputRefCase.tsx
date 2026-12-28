import {
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ComponentRef,
  type ElementType,
} from 'react'
import { Button, Dialog, Paragraph, Popover, YStack, styled } from 'thestralui'
import { Input, TextArea } from 'thestralui/unstyled'

const StyledInput = styled(Input, { displayName: 'ReferenceField' })
const StyledArea = styled(TextArea, { displayName: 'ReferenceNotes' })
const NestedInput = styled(StyledInput, { displayName: 'NestedReferenceField' })
const NestedArea = styled(StyledArea, { displayName: 'NestedReferenceNotes' })

function InputHandle({ ref, ...props }: ComponentProps<typeof StyledInput>) {
  const field = useRef<ComponentRef<typeof StyledInput>>(null)
  useImperativeHandle(ref, () => field.current!)
  return <StyledInput ref={field} {...props} />
}

const inputs = [
  { name: 'input-ref-plain', field: Input },
  { name: 'textarea-ref-plain', field: TextArea, rows: 5 },
  { name: 'input-ref-styled', field: StyledInput },
  { name: 'textarea-ref-styled', field: StyledArea, rows: 5 },
  { name: 'input-ref-callback', field: StyledInput, callback: true },
  { name: 'textarea-ref-callback', field: StyledArea, callback: true },
  { name: 'input-ref-double-styled', field: NestedInput },
  { name: 'textarea-ref-double-styled', field: NestedArea },
  { name: 'input-ref-imperative', field: InputHandle, autofocus: true },
  { name: 'input-ref-as-child', field: Input, asChild: true },
]

type ReferenceFieldProps = {
  field: ElementType
  name: string
  rows?: number
  callback?: boolean
  asChild?: boolean
  autofocus?: boolean
}

function ReferenceField({
  field: Field,
  name,
  rows,
  callback,
  asChild,
  autofocus,
}: ReferenceFieldProps) {
  const node = useRef<HTMLElement | null>(null)
  const [tag, setTag] = useState('')
  const capture = useCallback((element: HTMLElement | null) => {
    node.current = element
  }, [])
  useLayoutEffect(() => {
    setTag(node.current?.tagName ?? '')
    if (autofocus) node.current?.focus()
  }, [autofocus])
  const label = name.replace(/-/g, ' ')
  return (
    <YStack gap="1">
      <Field
        id={name}
        aria-label={label}
        rows={rows}
        ref={callback ? capture : node}
        asChild={asChild}
      >
        {asChild && <input className="fixture-control" aria-label={label} />}
      </Field>
      <Button testID={`${name}-focus`} onPress={() => node.current?.focus()}>
        Focus field
      </Button>
      <Paragraph testID={`${name}-tag`}>{tag}</Paragraph>
    </YStack>
  )
}

export function InputRefCase() {
  const [dialog, showDialog] = useState(false)
  const [popover, showPopover] = useState(false)
  return (
    <YStack gap="2" padding="3">
      {inputs.map((input) => (
        <ReferenceField key={input.name} {...input} />
      ))}
      <Dialog modal={false} open={dialog} onOpenChange={showDialog}>
        <Dialog.Trigger asChild>
          <Button testID="input-ref-dialog-open">Inspect dialog field</Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Content>
            <Dialog.Title>Dialog field</Dialog.Title>
            <Dialog.Description>
              Focus the input through its forwarded reference.
            </Dialog.Description>
            <ReferenceField field={StyledInput} name="input-ref-dialog" />
            <Dialog.Close asChild>
              <Button testID="input-ref-dialog-close">Close dialog</Button>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
      <Popover open={popover} onOpenChange={showPopover}>
        <Popover.Trigger asChild>
          <Button testID="textarea-ref-popover-open">Inspect popover field</Button>
        </Popover.Trigger>
        <Popover.Content>
          <ReferenceField field={StyledArea} name="textarea-ref-popover" />
        </Popover.Content>
      </Popover>
    </YStack>
  )
}
