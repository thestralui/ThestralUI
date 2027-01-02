'use client'

import { useRef, useState } from 'react'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useControllableState } from '../../../hooks/use-controllable-state'
import { useDirection } from '../../../hooks/use-direction'
import { isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useEvent } from '../../../runtime/event'
import { ThestralUIProvider as renderer } from '../../../runtime/ports/component-host'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import { Combobox } from '../../forms/combobox/combobox.parts'
import { FieldBoundary } from '../../forms/field/field-boundary'
import { ControlSymbol } from '../../media/icon/control-symbol'
import { Dialog } from '../dialog/dialog.skin'
import type { Command, CommandPaletteProps } from './command-palette.types'
import { CommandScope } from './scope'

export function CommandPalette(props: CommandPaletteProps) {
  const { label, commands, disabled, loading, error, emptyText, testID } = props
  const system = useLook(props.native)
  const direction = useDirection(props.direction)
  const large = useAccessibleLayout()
  const iconSize = large ? 28 : 18
  const title = useControlTypography(large ? 'label' : 'title')
  const close = useLeafMessage('dialog.close', 'Close')
  const [expanded, request] = useControllableState({
    prop: props.open,
    defaultProp: !!props.defaultOpen,
    onChange: props.onOpenChange,
    preventUpdate: disabled,
    notifyOnEdit: true,
  })
  const open = expanded && !disabled
  const [results, setResults] = useState(true)
  const [query, setQuery] = useState('')
  const pending = useRef<Command | undefined>(undefined)
  const trigger = useRef<{ focus(): void } | null>(null)
  const frame = useRef<ReturnType<typeof renderer.requestFrame> | undefined>(undefined)
  const change = useEvent((next: boolean) => {
    if (disabled || open === next) return
    if (next) setResults(true)
    request(next)
  })
  const isOpen = useEvent(() => open)
  const run = useEvent((id: string) => {
    if (!open || loading || error || pending.current) return
    const command = commands.find((c) => c.value === id)
    if (!command || command.disabled) return
    pending.current = command
    change(false)
    queueMicrotask(() => {
      if (pending.current === command && isOpen()) pending.current = undefined
    })
  })
  const finish = useEvent(() => {
    const command = pending.current
    pending.current = undefined
    if (!command || disabled || open || loading || error) return
    frame.current = renderer.requestFrame(() => {
      frame.current = undefined
      if (!isOpen()) command.run()
    })
  })
  useIsomorphicLayoutEffect(() => {
    if (open) setResults(true)
    else setQuery('')
    if (disabled) pending.current = undefined
    return () => {
      if (frame.current !== undefined) renderer.cancelFrame(frame.current)
    }
  }, [open, disabled])

  return (
    <View direction={direction} style={props.style} minHeight={48}>
      <CommandScope
        commands={[
          {
            id: 'palette',
            title: label,
            key: 'k',
            enabled: !disabled && !open,
            onPress: () => change(true),
          },
        ]}
      >
        <Dialog
          modal
          native={system}
          open={open}
          onOpenChange={(next) => {
            if (!isWeb && system && !next && results && !pending.current)
              setResults(false)
            else change(next)
          }}
        >
          <Dialog.Trigger asChild>
            <Button
              native={system}
              testID={testID}
              disabled={disabled}
              ref={(node) => {
                trigger.current = node
              }}
            >
              {label}
            </Button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay backgroundColor="shadow-color" opacity={0.45} />
            <Dialog.Content
              direction={direction}
              width={!isWeb && system ? '100%' : '90%'}
              maxWidth={520}
              {...(isWeb && { maxHeight: '90%' })}
              gap={12}
              padding={16}
              aria-label={label}
              {...((isWeb || !system) && {
                onEscapeKeyDown: (event) => {
                  if (results) {
                    event.cancel()
                    setResults(false)
                  }
                },
              })}
              onCloseAutoFocus={() => {
                // The native dialog restores reader focus to its own trigger.
                if (isWeb) trigger.current?.focus()
                finish()
              }}
            >
              <View flexDirection="row" alignItems="center" gap={8}>
                <Dialog.Title
                  flex={1}
                  {...(!isWeb && (system || large) && title.text)}
                  {...(!isWeb && system && { textAlign: 'left', paddingInlineStart: 16 })}
                >
                  {label}
                </Dialog.Title>
                <Button
                  testID={testID && testID + '-close'}
                  native={system}
                  aria-label={close}
                  variant="plain"
                  minWidth={44}
                  minHeight={44}
                  iconSize={iconSize}
                  icon={<ControlSymbol name="close" size={iconSize} />}
                  onPress={() => change(false)}
                />
              </View>
              <FieldBoundary>
                {open && (
                  <Combobox
                    label={label}
                    placeholder={props.placeholder ?? label}
                    native={system}
                    options={commands}
                    value=""
                    onValueChange={run}
                    testID={testID && testID + '-query'}
                    presentation="inline"
                    open={results}
                    query={query}
                    onQueryChange={(text) => {
                      if (!pending.current) setQuery(text)
                    }}
                    onOpenChange={(next) => {
                      if (!pending.current) setResults(next)
                    }}
                    autoFocus
                    loading={loading}
                    error={error}
                    emptyText={emptyText}
                    direction={direction}
                    locale={props.locale}
                  />
                )}
              </FieldBoundary>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      </CommandScope>
    </View>
  )
}
