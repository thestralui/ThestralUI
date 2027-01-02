'use client'
import { cloneElement, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useControlFocus } from '../../forms/field/use-control-focus'
import { useComposedRefs } from '../../../runtime/refs'
import type { ThestralUIElement } from '../../../styling/types/types'
import { useEvent } from '../../../runtime/event'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { PresentationButton } from '../../actions/button/presentation-button'
import { ScrollView } from '../../layout/scroll-view'
import { Dialog } from '../dialog/dialog.skin'
import { Popover } from '../popover/popover.skin'
import { Sheet } from '../sheet/sheet.skin'
import { useCompactPresentation } from './use-compact-presentation'

/** Keep the transaction above the responsive presentation. Replacing the owner
 * invalidates every pending callback from the previous editing session. */
export function useChoiceDraft<T>(
  value: T,
  commit: (value: T) => void,
  options: {
    disabled?: boolean
    equals?: (a: T, b: T) => boolean
    valid?: (value: T) => boolean
    onFocus?: () => void
    onBlur?: () => void
  } = {}
) {
  type Session = { owner: T; draft: T; token: object }
  const { disabled, equals = Object.is, valid, onFocus, onBlur } = options
  const [session, setSession] = useState<Session>()
  const current = useRef<Session | undefined>(undefined)
  const active =
    session && !disabled && equals(value, session.owner) ? session : undefined
  const token = active?.token
  const close = useEvent(() => {
    if (!current.current) return
    current.current = undefined
    setSession(undefined)
    onBlur?.()
  })
  useIsomorphicLayoutEffect(() => {
    if (!active && session) close()
  }, [active, session, close])
  useIsomorphicLayoutEffect(
    () => () => {
      current.current = undefined
    },
    []
  )
  const open = useEvent(() => {
    if (current.current || disabled) return
    current.current = { owner: value, draft: value, token: {} }
    setSession(current.current)
    onFocus?.()
  })
  const accept = useEvent((id: object | undefined) => {
    const edit = current.current
    if (
      !edit ||
      edit.token !== id ||
      disabled ||
      !equals(edit.owner, value) ||
      (valid && !valid(edit.draft))
    )
      return
    current.current = undefined
    setSession(undefined)
    if (!equals(value, edit.draft)) commit(edit.draft)
    onBlur?.()
  })
  // A second press can arrive before React has rendered the first edit.
  function updateDraft(update: (draft: T) => T) {
    const edit = current.current
    if (!edit || edit.token !== token) return
    current.current = { ...edit, draft: update(edit.draft) }
    setSession(current.current)
  }
  return {
    open: !!active,
    draft: active ? active.draft : value,
    updateDraft,
    setDraft: (draft: T) => updateDraft(() => draft),
    onOpenChange(next: boolean) {
      if (next) open()
      else if (current.current?.token === token) close()
    },
    onApply: () => accept(token),
    applyDisabled: !active || (valid && !valid(active.draft)),
  }
}

export type ChoiceSurfaceProps = {
  label: string
  open: boolean
  onOpenChange: (open: boolean) => void
  trigger: ReactElement
  children: ReactNode
  inline?: boolean
  /** The search editor owns opening, active descendant and browser focus. */
  editable?: boolean
  onApply?: () => void
  applyDisabled?: boolean
  testID?: string
  direction?: 'ltr' | 'rtl'
}

export function ChoiceSurface({
  label,
  open,
  onOpenChange,
  trigger,
  children,
  inline,
  editable,
  onApply,
  applyDisabled,
  testID,
  direction,
}: ChoiceSurfaceProps) {
  const compact = useCompactPresentation()
  const button = trigger as ReactElement<{
    ref?: React.Ref<ThestralUIElement>
    onPress?: () => void
    'aria-expanded'?: boolean
  }>
  const target = useRef<ThestralUIElement>(null)
  const ref = useComposedRefs(target, button.props.ref)
  const focus = useControlFocus(target)
  const wasOpen = useRef(open)
  useIsomorphicLayoutEffect(() => {
    if (!isWeb && !inline && wasOpen.current && !open) focus.current?.focus()
    wasOpen.current = open
  }, [open, inline, focus])
  const title = useControlTypography('title')
  const action = useControlTypography('label')
  const apply = useLeafMessage('kit.apply', 'Apply')
  const cancel = useLeafMessage('kit.cancel', 'Cancel')
  const close = useLeafMessage('kit.close', 'Close')
  const dismiss = () => onOpenChange(false)
  const choices = (
    <>
      {!inline && !editable && (
        <Text {...title.text} color="color">
          {label}
        </Text>
      )}
      {children}
    </>
  )
  // Bound only the web editor. The actions must stay in view when a month
  // and time wheels together exceed the height of the dialog or popover.
  const scrollChoices = isWeb && !inline
  const content = open && (
    <View
      gap={12}
      direction={direction}
      testID={testID && testID + '-surface'}
      flexShrink={scrollChoices ? 1 : undefined}
    >
      {scrollChoices ? (
        <ScrollView flexShrink={1}>
          <View gap={12} padding={4}>
            {choices}
          </View>
        </ScrollView>
      ) : (
        choices
      )}
      {(onApply || (!inline && (!isWeb || compact))) && (
        <View flexDirection="row" flexWrap="wrap" gap={8} justifyContent="flex-end">
          <PresentationButton
            paddingHorizontal={16}
            testID={testID && testID + '-cancel'}
            onPress={dismiss}
          >
            <Text {...action.text} color="color">
              {onApply ? cancel : close}
            </Text>
          </PresentationButton>
          {onApply && (
            <PresentationButton
              backgroundColor="color"
              paddingHorizontal={16}
              disabled={applyDisabled}
              opacity={applyDisabled ? 0.45 : 1}
              testID={testID && testID + '-apply'}
              onPress={onApply}
            >
              <Text {...action.text} color="background">
                {apply}
              </Text>
            </PresentationButton>
          )}
        </View>
      )}
    </View>
  )
  if (inline)
    return (
      <>
        {trigger}
        {content}
      </>
    )
  if (!isWeb) {
    return (
      <>
        {editable
          ? cloneElement(button, { ref })
          : cloneElement(button, {
              ref,
              'aria-expanded': open,
              onPress: () => {
                button.props.onPress?.()
                onOpenChange(true)
              },
            })}
        <Sheet
          native={false}
          modal
          aria-label={label}
          open={open}
          onOpenChange={onOpenChange}
          snapPoints={[85]}
          moveOnKeyboardChange
          dismissOnSnapToBottom
          unmountChildrenWhenHidden
        >
          <Sheet.Overlay />
          <Sheet.Container backgroundColor="background">
            <Sheet.Handle />
            <Sheet.ScrollView keyboardShouldPersistTaps="handled">
              <View padding={12}>{content}</View>
            </Sheet.ScrollView>
          </Sheet.Container>
        </Sheet>
      </>
    )
  }
  if (compact)
    return (
      <Dialog native={false} modal open={open} onOpenChange={onOpenChange}>
        {editable ? trigger : <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
        <Dialog.Portal>
          <Dialog.Overlay backgroundColor="shadow-color" opacity={0.45} />
          <Dialog.Content
            aria-label={label}
            width="94%"
            maxWidth={440}
            maxHeight="90%"
            padding={12}
          >
            {content}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    )
  return (
    <Popover
      native={false}
      open={open}
      onOpenChange={onOpenChange}
      placement="bottom-start"
    >
      {editable ? (
        <Popover.Anchor asChild>{trigger}</Popover.Anchor>
      ) : (
        <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      )}
      <Popover.Content
        aria-label={label}
        disableFocusScope={editable}
        trapFocus={!editable}
        width={editable && isWeb ? 'var(--thestralui-popper-anchor-width, 408px)' : 408}
        maxWidth="94vw"
        maxHeight="85vh"
        alignItems="stretch"
        borderWidth={1}
        borderColor="border-color"
        boxShadow="0 6px 24px shadow-color"
      >
        {content}
      </Popover.Content>
    </Popover>
  )
}
