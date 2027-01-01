import type { ChoiceEvent, ChoiceHandle } from '@thestralui/contracts/input/choice-host'
import { useLayoutEffect, useMemo, useRef, useState, useImperativeHandle } from 'react'
import { useEvent } from '../../../runtime/event'
import { getChoiceHost } from '../../../runtime/ports/choices'
import { registerSystemEditor } from '../../../runtime/ports/text-input'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { nativeControlTarget } from '../../native-control-target'
import type { AndroidChoicesProps } from './combobox.system'

let revision = 0

export function AndroidChoices({
  controlRef,
  onEvent,
  onBackspace,
  options,
  query,
  displayText,
  hint,
  label,
  expanded,
  enabled,
  testID,
  readOnly = false,
  direction = 'ltr',
  autoFocus = false,
}: AndroidChoicesProps) {
  const [Host] = useState(getChoiceHost)
  const dark = useThemeScheme() === 'dark'
  const typography = useControlTypography('body')
  const [ack, acknowledge] = useState({ textEventCount: 0 })
  const rows = useMemo(
    () =>
      options.map(({ value, label, disabled, testID }) => ({
        value,
        label,
        disabled: !!disabled,
        testID,
      })),
    [options]
  )
  const configuration = useMemo(
    () => ({
      revision: ++revision,
      options: rows,
      query,
      displayText,
      hint,
      label,
      expanded,
      enabled,
      testID,
      readOnly,
      direction,
      autoFocus,
      dark,
      ...ack,
    }),
    [
      rows,
      query,
      displayText,
      hint,
      label,
      expanded,
      enabled,
      testID,
      readOnly,
      direction,
      autoFocus,
      dark,
      ack,
    ]
  )
  const editor = useRef<ReturnType<typeof registerSystemEditor>>(undefined)
  const field = useRef<ChoiceHandle>(null)
  useImperativeHandle(
    controlRef,
    () => ({
      focus: () => field.current?.focus(),
      blur: () => field.current?.blur(),
      getNativeRef: () => field.current?.getNativeRef(),
    }),
    []
  )
  useLayoutEffect(() => {
    const target = field.current?.getNativeRef()
    if (!target) return
    const registration = registerSystemEditor(target, () => field.current?.blur())
    editor.current = registration
    return () => {
      registration.unregister()
      editor.current = undefined
    }
  }, [])
  const latest = useRef(0)
  const receive = useEvent(({ nativeEvent }: { nativeEvent: ChoiceEvent }) => {
    if (!field.current || nativeEvent.revision !== configuration.revision) return
    if (nativeEvent.kind === 'focus') {
      if (nativeEvent.focused) editor.current?.onFocus()
      else editor.current?.onBlur()
    } else if (nativeEvent.kind === 'query') {
      if (nativeEvent.textEventCount <= latest.current) return
      latest.current = nativeEvent.textEventCount
      acknowledge({ textEventCount: nativeEvent.textEventCount })
    } else if (nativeEvent.kind === 'pick' || nativeEvent.kind === 'open') {
      // Repaint even when the owner declines a close, selection or query.
      acknowledge((current) => ({ ...current }))
    }
    onEvent(nativeEvent)
  })
  if (!Host) return null
  return (
    <Host
      ref={field}
      configuration={configuration}
      onChoice={receive}
      onEmptyBackspace={({ nativeEvent }) => {
        if (field.current && nativeEvent.revision === configuration.revision)
          onBackspace?.()
      }}
      style={{
        flexGrow: 1,
        flexShrink: 1,
        minWidth: 0,
        height: Math.max(nativeControlTarget.minimum, typography.token.lineHeight + 32),
      }}
    />
  )
}
