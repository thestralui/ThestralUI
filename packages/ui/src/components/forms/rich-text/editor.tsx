'use client'

import type {
  RichAdapter,
  RichCommand,
  RichHandle,
  RichState,
  TextSelection,
} from '@thestralui/contracts/input/rich-text'
import { useContext, useMemo, useRef, useState } from 'react'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useDirection } from '../../../hooks/use-direction'
import { isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useTheme } from '../../../styling/theme/useTheme'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import { FieldBoundary } from '../field/field-boundary'
import { FieldControlContext } from '../field/field-context'
import { useValueField } from '../field/use-value-field'
import { Input } from '../input/input.skin'
import type { RichTextEditorProps } from './rich-text.types'
import { Toolbar } from './toolbar'

type History = { past: string[]; present: string; future: string[] }

export function createRichTextEditor({ Host, frame, parse, safeLink }: RichAdapter) {
  return function RichTextEditor(props: RichTextEditorProps) {
    const { label, labels, placeholder, testID } = props
    const theme = useTheme()
    const type = useControlTypography(props.typographyRole ?? 'body')
    const direction = useDirection(props.direction)
    const system = useLook(props.native)
    const value = useMemo(
      () => (props.value === undefined ? undefined : parse(props.value).html),
      [props.value]
    )
    const [initial] = useState(() => parse(props.defaultValue ?? '').html)
    const field = useValueField<string, RichHandle>(
      { ...props, value, defaultValue: initial },
      ''
    )
    const { controlRef, disabled, readOnly, editorProps } = field
    const { dataProps } = useContext(FieldControlContext)
    const [focused, setFocused] = useState(false)
    const [format, setFormat] = useState<RichState>({})
    const selection = useRef<TextSelection>({ start: 0, end: 0, text: '' })
    const [link, setLink] = useState<TextSelection>()
    const [url, setUrl] = useState('')
    const [invalid, setInvalid] = useState(false)
    const [history, setHistory] = useState<History>(() => ({
      past: [],
      present: field.value,
      future: [],
    }))
    const pending = useRef<History | undefined>(undefined)
    const locked = disabled || readOnly

    // Move history only after the owner accepts an edit. A replacement from
    // another document must not make that document's predecessor undoable.
    useIsomorphicLayoutEffect(() => {
      if (history.present !== field.value) {
        const request = pending.current
        pending.current = undefined
        setHistory(
          request?.present === field.value
            ? request
            : { past: [], present: field.value, future: [] }
        )
        setLink(undefined)
      }
      if (locked) setLink(undefined)
    }, [field.value, history.present, locked])

    function propose(next: History) {
      if (locked || next.present === field.value) return
      pending.current = next
      field.setValue(next.present)
    }
    function change(html: string) {
      propose({
        past: [...history.past.slice(-79), field.value],
        present: html,
        future: [],
      })
    }

    function run(command: RichCommand) {
      if (locked) return
      const { past, present, future } = history
      const editor = controlRef.current
      if (command === 'undo') {
        if (past.length)
          propose({
            past: past.slice(0, -1),
            present: past[past.length - 1]!,
            future: [present, ...future],
          })
      } else if (command === 'redo') {
        if (future.length)
          propose({
            past: [...past, present],
            present: future[0]!,
            future: future.slice(1),
          })
      } else if (command === 'link') {
        if (format.link?.isBlocking) return
        setUrl('')
        setInvalid(false)
        setLink(selection.current)
        return
      } else if (!format[command]?.isBlocking) {
        editor?.toggle(command)
      }
      // Android moves the caret to the start of the selection on refocus.
      if (!focused) editor?.focus()
    }

    function dismiss() {
      setLink(undefined)
      controlRef.current?.focus()
    }

    function apply() {
      if (!link || locked) return
      const href = safeLink(url)
      if (!href) {
        setInvalid(true)
        return
      }
      controlRef.current?.setLink(link, href)
      dismiss()
    }

    const ink = theme.color?.val ?? '#222222'
    return (
      <FieldBoundary>
        <View
          {...dataProps}
          style={props.style}
          direction={direction}
          opacity={disabled ? 0.55 : 1}
          borderWidth={2}
          borderColor={focused ? 'outline-color' : 'border-color'}
          borderRadius={system ? 12 : 8}
          minWidth={0}
          overflow="hidden"
          backgroundColor="background"
        >
          {!locked && (
            <Toolbar
              system={system}
              testID={testID}
              labels={labels}
              run={run}
              state={format}
              undo={!!history.past.length}
              redo={!!history.future.length}
            />
          )}
          {link && !locked && (
            <View padding={8} gap={8}>
              <Input
                native={system}
                autoFocus
                autoCapitalize="none"
                autoCorrect={false}
                inputMode="url"
                aria-label={labels?.url ?? 'Link address'}
                placeholder="https://"
                value={url}
                testID={testID && testID + '-url'}
                aria-invalid={invalid}
                onChangeText={(text) => {
                  setUrl(text)
                  setInvalid(false)
                }}
                {...(isWeb
                  ? {
                      onKeyDown: (event) => {
                        if (event.key === 'Escape' || event.key === 'Enter') {
                          event.preventDefault()
                          if (event.key === 'Enter') apply()
                          else dismiss()
                        }
                      },
                    }
                  : { onSubmitEditing: apply })}
              />
              {invalid && (
                <Text {...type.text} role="alert" color="color">
                  {labels?.invalidLink ?? 'Use an http, https, mailto or tel address.'}
                </Text>
              )}
              <View flexDirection="row" gap={6} flexWrap="wrap">
                <Button
                  native={system}
                  testID={testID && testID + '-apply'}
                  onPress={apply}
                >
                  {labels?.apply ?? 'Apply link'}
                </Button>
                {format.link?.isActive && (
                  <Button
                    native={system}
                    onPress={() => {
                      controlRef.current?.removeLink(link)
                      dismiss()
                    }}
                  >
                    {labels?.remove ?? 'Remove link'}
                  </Button>
                )}
                <Button native={system} variant="bordered" onPress={dismiss}>
                  {labels?.cancel ?? 'Cancel'}
                </Button>
              </View>
            </View>
          )}
          <View position="relative">
            <Host
              controlRef={controlRef}
              frame={frame}
              label={label}
              testID={testID}
              id={editorProps.id}
              required={props.required}
              labelledBy={editorProps['aria-labelledby']}
              describedBy={editorProps['aria-describedby']}
              hint={editorProps.accessibilityHint}
              invalid={
                !!editorProps['aria-invalid'] && editorProps['aria-invalid'] !== 'false'
              }
              disabled={disabled}
              readOnly={readOnly}
              direction={direction}
              placeholder={placeholder}
              color={ink}
              accent={theme.accent?.val ?? ink}
              muted={theme['placeholder-color']?.val ?? ink}
              background={theme.background?.val ?? 'transparent'}
              fontFamily={type.style.fontFamily}
              fontSize={type.token.size}
              lineHeight={type.token.lineHeight}
              value={field.value}
              onChange={change}
              onSelection={(range) => {
                selection.current = range
              }}
              onState={setFormat}
              onShortcut={run}
              onFocus={() => {
                setFocused(true)
                field.onFocus()
              }}
              onBlur={() => {
                setFocused(false)
                field.onBlur()
              }}
            />
            {/* The engine's iOS label can scroll out of the RTL viewport and
              its web placeholder floats left. Keep the hint outside the document. */}
            {direction === 'rtl' && placeholder && !field.value && (
              <View
                position="absolute"
                inset={10}
                direction={direction}
                alignItems="flex-start"
                pointerEvents="none"
                aria-hidden
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                <Text
                  {...type.text}
                  maxWidth="100%"
                  color="placeholder-color"
                  textAlign="right"
                >
                  {placeholder}
                </Text>
              </View>
            )}
          </View>
        </View>
      </FieldBoundary>
    )
  }
}
