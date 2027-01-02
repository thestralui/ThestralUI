'use client'

import { formatControlMessage } from '@thestralui/core/messages'
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useStatus } from '../../../behaviors/accessibility/use-status'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useControllableState } from '../../../hooks/use-controllable-state'
import { useDirection } from '../../../hooks/use-direction'
import { useKeyboardFrame } from '../../../hooks/use-keyboard-visible/keyboard-frame'
import { useWindowDimensions } from '../../../hooks/use-window-dimensions'
import { isAndroid, isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useEvent } from '../../../runtime/event'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import { ControlSymbol } from '../../media/icon/control-symbol'
import { ChoiceSurface } from '../../overlays/presentation/choice-surface'
import { useCompactPresentation } from '../../overlays/presentation/use-compact-presentation'
import { FieldBoundary } from '../field/field-boundary'
import { Input } from '../input/input.skin'
import { filterSuggestions, suggestionIndex } from './combobox.model'
import { AndroidChoices } from './combobox.system'
import type { ComboboxProps } from './combobox.types'
import { Results, useResults } from './results'
import { useSelectionField } from './selection'

function Magnifier({ size, rtl }: { size: number; rtl: boolean }) {
  const stroke = Math.max(1.5, size / 10)
  return (
    <View
      aria-hidden
      accessible={false}
      pointerEvents="none"
      position="absolute"
      testID="search-magnifier"
      left={rtl ? undefined : 12}
      right={rtl ? 12 : undefined}
      width={size}
      height={size}
      direction="ltr"
    >
      <View
        width={size * 0.75}
        height={size * 0.75}
        borderRadius={size}
        borderWidth={stroke}
        borderColor="color-10"
      />
      <View
        position="absolute"
        width={size * 0.48}
        height={stroke}
        bottom={size * 0.16}
        right={-stroke / 2}
        rotate="45deg"
        backgroundColor="color-10"
        borderRadius={stroke}
      />
    </View>
  )
}

export function Combobox(props: ComboboxProps) {
  const { label, testID, options, multiple, loading, error, presentation, placeholder } =
    props
  const system = useLook(props.native)
  const direction = useDirection(props.direction)
  const locale = props.locale ?? pageLanguage?.()
  const compact = useCompactPresentation()
  const inline = presentation === 'inline'
  const material = isAndroid && system && !inline
  const modal = !inline && !material && (!isWeb || compact)
  const typography = useControlTypography(props.typographyRole ?? 'body')
  const large = useAccessibleLayout()
  const { height } = useWindowDimensions()
  const keyboard = useKeyboardFrame()
  const iconSize = large ? 28 : Math.max(18, typography.token.size)
  const searchIcon = inline && (isWeb || !system)
  const field = useSelectionField<{ focus(): void }>(props, system)
  const { values, disabled, readOnly, editorProps, controlRef } = field
  const [expanded, setExpanded] = useControllableState({
    prop: props.open,
    defaultProp: !!props.defaultOpen,
    preventUpdate: disabled,
    notifyOnEdit: true,
    onChange: props.onOpenChange,
  })
  const open = expanded && !disabled
  const [query, setQuery] = useControllableState({
    prop: props.query,
    defaultProp: props.defaultQuery ?? '',
    preventUpdate: disabled || readOnly,
    notifyOnEdit: true,
    onChange: props.onQueryChange,
  })
  const [composition, setComposition] = useState<string>()
  const pending = useRef<boolean | undefined>(undefined)
  const show = useEvent((next: boolean) => {
    if (disabled || next === (pending.current ?? open)) return
    pending.current = next
    setExpanded(next)
    queueMicrotask(() => {
      pending.current = undefined
    })
  })
  const listId = useId()
  const byId = useMemo(
    () => suggestionIndex(options, process.env.NODE_ENV !== 'production'),
    [options]
  )
  const filter = props.filter === 'manual' ? '' : query
  const unavailable = !!loading || !!error
  const items = useMemo(
    () => (unavailable ? [] : filterSuggestions(byId, filter, locale)),
    [byId, filter, locale, unavailable]
  )
  // Leave the query, tokens and dismiss action above the software keyboard.
  // The sheet remains scrollable when a selection spans several lines.
  const available = Math.min(height, keyboard?.screenY ?? height)
  const listHeight =
    !isWeb && large
      ? Math.min(288, Math.max(96, available * (multiple && values.length ? 0.24 : 0.35)))
      : inline && large
        ? Math.min(520, Math.max(144, available * 0.5))
        : 288
  const results = useResults(
    items,
    values,
    open && !material,
    typography.token.lineHeight,
    listHeight
  )
  const { active, list } = results
  const lastToken = useRef<{ focus(): void } | null>(null)
  const [snapshots, remember] = useState(() => new Map<string, string>())
  useIsomorphicLayoutEffect(() => {
    remember((previous) => {
      const current = new Map<string, string>()
      for (const id of values) {
        const text = byId.get(id)?.label ?? previous.get(id)
        if (text !== undefined) current.set(id, text)
      }
      if (
        previous.size === current.size &&
        values.every((id) => previous.get(id) === current.get(id))
      )
        return previous
      return current
    })
  }, [byId, values])
  const textOf = (id: string) =>
    byId.get(id)?.label ?? snapshots.get(id) ?? props.selectedLabel?.(id) ?? id
  const selected = !multiple && values.length ? textOf(values[0]) : ''
  const clear = useLeafMessage('kit.clear', 'Clear')
  const remove = useLeafMessage('chip.remove', 'Remove {label}')
  const busy = useLeafMessage('kit.loading', 'Loading')
  const empty = useLeafMessage(
    'combo.noResults',
    'No matching results',
    undefined,
    props.emptyText
  )
  const count = useLeafMessage('combo.results', 'Results: {count}', {
    count: numberFormat({}, locale).format(items.length),
  })
  const message = error || (loading ? busy : items.length ? undefined : empty)
  const status = useStatus(open ? (message ?? count) : '', 200)
  const previous = useRef<string | null>(null)
  const notifyActive = useEvent((id: string | null) => {
    if (previous.current === id) return
    previous.current = id
    props.onActiveChange?.(id)
  })
  useIsomorphicLayoutEffect(() => {
    if (!open || unavailable) notifyActive(null)
    else if (!material) notifyActive(active.id ?? null)
  }, [open, active.id, material, unavailable, notifyActive])

  const end = useRef<{ query: string; length: number } | undefined>(undefined)
  const reachEnd = useEvent((loaded: number) => {
    if (!open || unavailable || !loaded || loaded !== items.length || !props.onEndReached)
      return
    if (end.current?.query === query && end.current.length === loaded) return
    end.current = { query, length: loaded }
    props.onEndReached()
  })
  useEffect(() => {
    if (!material && list.lastVisible >= items.length - 5) reachEnd(items.length)
  }, [query, open, material, items.length, list.lastVisible, unavailable, reachEnd])

  const edit = (text: string) => {
    if (disabled || readOnly) return
    if (text !== query) setQuery(text)
    show(true)
  }
  const pick = useEvent((id: string) => {
    if (
      !open ||
      readOnly ||
      unavailable ||
      disabled ||
      !items.some((item) => item.id === id && !item.disabled)
    )
      return
    // Clearing a manual query can replace the whole result set in this event.
    const picked = byId.get(id)
    if (picked) remember((previous) => new Map(previous).set(id, picked.label))
    field.toggle(id)
    if (query) setQuery('')
    if (!multiple) show(false)
  })
  const focusToken = () => {
    if (multiple && !query && !readOnly && !disabled) lastToken.current?.focus()
  }
  function onKeyDown(e: KeyboardEvent<React.ComponentRef<'input'>>) {
    if (
      disabled ||
      e.nativeEvent?.isComposing ||
      composition !== undefined ||
      e.keyCode === 229
    )
      return
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        if (!open) show(true)
        else active.move(e.key === 'ArrowDown' ? 1 : -1)
        break
      case 'Home':
      case 'End':
        if (!open || query) return
        if (e.key === 'Home') active.first()
        else active.last()
        break
      case 'Enter':
        if (!open) return
        if (active.id) pick(active.id)
        break
      case 'Escape':
        if (!open) return
        e.stopPropagation?.()
        show(false)
        break
      case 'Backspace':
        if (query || !multiple || !values.length || readOnly) return
        focusToken()
        break
      case 'Tab':
        if (!modal) show(false)
        return
      default:
        return
    }
    e.preventDefault()
  }

  const inDialog = modal && open
  const focused = useRef(false)
  const ignoreFocus = useRef(false)
  const wasOpen = useRef(open)
  useIsomorphicLayoutEffect(() => {
    if (wasOpen.current && !open) {
      setComposition(undefined)
      // ChoiceSurface restores reader focus on phones. Focusing the text
      // editor there would raise the keyboard and present the sheet again.
      if (modal && isWeb && !disabled) {
        ignoreFocus.current = true
        controlRef.current?.focus()
        ignoreFocus.current = false
      } else if (modal || !focused.current) field.onBlur()
    }
    wasOpen.current = open
  }, [open, modal, disabled, controlRef, field.onBlur])
  const clearButton = !disabled && !readOnly && !!(query || selected) && (
    <Button
      native={system}
      testID={testID && testID + '-clear'}
      aria-label={clear}
      variant="plain"
      iconSize={iconSize}
      icon={<ControlSymbol name="close" size={iconSize} />}
      onPress={() => {
        if (query) setQuery('')
        else field.setValue('')
        controlRef.current?.focus()
      }}
    />
  )
  function enter() {
    focused.current = true
    field.onFocus()
  }
  function leave() {
    focused.current = false
    queueMicrotask(() => {
      if (!focused.current && (!open || inline)) field.onBlur()
    })
  }
  function editor(inside: boolean) {
    const visible = inside === inDialog
    return (
      <View
        position="relative"
        flexDirection="row"
        alignItems="center"
        gap={4}
        paddingInlineStart={inline && !searchIcon ? iconSize + 20 : 0}
      >
        <Input
          {...editorProps}
          ref={(target) => {
            if (visible) controlRef.current = target
          }}
          id={visible ? editorProps.id : undefined}
          name={undefined}
          required={undefined}
          aria-required={props.required}
          type="search"
          aria-label={label}
          role="combobox"
          native={system}
          autoFocus={inside || props.autoFocus}
          autoComplete="off"
          autoCorrect={false}
          placeholder={placeholder}
          {...(searchIcon && { paddingInlineStart: iconSize + 22 })}
          direction={direction}
          {...(!isWeb && direction === 'rtl' && { textAlign: 'right' })}
          testID={visible ? testID : undefined}
          aria-autocomplete="list"
          aria-expanded={visible && open}
          aria-controls={visible && open ? listId : undefined}
          aria-activedescendant={
            visible && open && active.id ? listId + '-' + active.index : undefined
          }
          value={
            visible && open && !readOnly ? (composition ?? query) : selected || query
          }
          onChange={(e) => {
            if (composition !== undefined) setComposition(e.target.value)
            else edit(e.target.value)
          }}
          onKeyDown={onKeyDown}
          onFocus={() => {
            enter()
            if (!ignoreFocus.current) show(true)
          }}
          onBlur={leave}
          {...(isWeb && {
            onClick: () => show(true),
            onCompositionStart: () => setComposition(query),
            onCompositionEnd: (e) => {
              setComposition(undefined)
              edit(e.currentTarget.value)
            },
          })}
          flex={1}
          minWidth={0}
          minHeight={48}
          fontSize={typography.token.size}
        />
        {inline && <Magnifier size={iconSize} rtl={direction === 'rtl'} />}
        {visible && clearButton}
      </View>
    )
  }
  const tokens = multiple && values.length > 0 && (
    <View flexDirection="row" flexWrap="wrap" gap={6}>
      {values.map((id, i) => {
        const text = textOf(id)
        return readOnly || disabled ? (
          <Text key={id} color="color">
            {text}
          </Text>
        ) : (
          <Button
            key={id}
            native={system}
            maxWidth="100%"
            iconSize={iconSize}
            iconAfter={<ControlSymbol name="close" size={iconSize} />}
            ref={(node) => {
              if (i === values.length - 1) lastToken.current = node
            }}
            testID={testID && testID + '-remove-' + id}
            aria-label={formatControlMessage(remove, { label: text })}
            onPress={() => {
              field.toggle(id)
              controlRef.current?.focus()
            }}
          >
            {text}
          </Button>
        )
      })}
    </View>
  )
  return (
    <FieldBoundary>
      <View
        direction={direction}
        style={props.style}
        gap={8}
        {...(isWeb && { onFocus: enter, onBlur: leave })}
      >
        {!inDialog && tokens}
        {material ? (
          <>
            <View flexDirection="row" alignItems="center" gap={4}>
              <AndroidChoices
                query={query}
                displayText={selected || query}
                options={items}
                expanded={open}
                enabled={!disabled}
                hint={placeholder ?? ''}
                label={[label, editorProps.accessibilityHint].filter(Boolean).join('. ')}
                autoFocus={props.autoFocus}
                readOnly={readOnly}
                testID={testID}
                direction={direction}
                controlRef={controlRef}
                onBackspace={focusToken}
                onEvent={(e) => {
                  switch (e.kind) {
                    case 'focus':
                      if (e.focused) field.onFocus()
                      else field.onBlur()
                      break
                    case 'query':
                      edit(e.text)
                      break
                    case 'pick':
                      pick(e.value)
                      break
                    case 'open':
                      show(e.open)
                      break
                    case 'active':
                      notifyActive(e.value)
                      break
                    case 'endReached':
                      reachEnd(e.loaded)
                      break
                  }
                }}
              />
              {clearButton}
            </View>
            {open && message && <Text color="color">{message}</Text>}
          </>
        ) : (
          <ChoiceSurface
            editable
            inline={inline}
            trigger={editor(false)}
            label={label}
            direction={direction}
            open={open}
            onOpenChange={show}
            testID={testID}
          >
            {inDialog && (
              <>
                {tokens}
                {editor(true)}
              </>
            )}
            <Results
              results={results}
              direction={direction}
              id={listId}
              label={label}
              mode={field.mode}
              values={values}
              pick={pick}
              system={system}
              message={message}
              loading={loading}
              readOnly={readOnly}
            />
          </ChoiceSurface>
        )}
        {status}
      </View>
    </FieldBoundary>
  )
}
