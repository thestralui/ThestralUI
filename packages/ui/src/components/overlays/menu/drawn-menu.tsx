import { DirectionProvider, useDirection } from '../../../hooks/use-direction'
import { useDrawnControl } from '../../../behaviors/control-mode/drawnDesign'
import { ControlSymbol, SystemSymbol } from '../../media/icon/control-symbol'
import {
  presentationPalette,
  systemColorPalettes,
} from '../../../styling/theme/system-colors'
import { minimumControlSize } from '../presentation/presentation-metrics'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { PresentationButton } from '../../actions/button/presentation-button'
import { isAndroid, isWeb } from '../../../runtime/environment'
import { Text } from '../../../styling/types/native-view'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { View } from '../../../styling/types/native-view'
import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { Popover } from '../popover'
import { ScrollView } from '../../layout/scroll-view'
import { useMenuSymbolSize } from '../presentation/use-compact-presentation'
import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { AccessibilityActionEvent } from '../../../styling/ports/native-host'
import type { MenuItem } from './menu.model'

type MenuProps = {
  single?: boolean
  items: readonly MenuItem[]
  onDismiss: () => boolean
}

function DeferredRows({
  item,
  single,
  onDismiss,
}: {
  single?: boolean
  item: Extract<MenuItem, { type: 'deferred' }>
  onDismiss: () => boolean
}) {
  // Returning to a previous loader starts a new request. Its last successful
  // actions may no longer be available while this request is pending.
  const messages = useMessages()
  const request = useMemo(() => ({ load: item.load }), [item.load])
  const [result, setResult] = useState<{
    request: typeof request
    rows?: readonly MenuItem[]
  }>()
  useEffect(() => {
    let active = true
    Promise.resolve()
      // The effect may already have been replayed or unmounted by this turn.
      .then(() => (active ? request.load() : []))
      .then(
        (rows) => {
          if (active) setResult({ request, rows })
        },
        () => {
          if (active) setResult({ request })
        }
      )
    return () => {
      active = false
    }
  }, [request])
  if (result?.request !== request)
    return (
      <Text padding="3" accessibilityLiveRegion="polite">
        {messages['menu.loading']}
      </Text>
    )
  return result.rows?.length ? (
    <MenuRows single={single} items={result.rows} onDismiss={onDismiss} />
  ) : (
    <Text padding="3" role="alert">
      {messages['menu.error']}
    </Text>
  )
}

function MenuRows({ items, single, onDismiss }: MenuProps) {
  const direction = useDirection()
  const row = useControlTypography('body')
  const mark = useMenuSymbolSize(row.token.size)
  // Once a single line fills a Material target, use the tighter vertical
  // inset so expanding a deferred group leaves room for trailing actions.
  const vertical = isAndroid && row.token.lineHeight >= minimumControlSize ? '2' : '3'
  const header = useControlTypography('label')
  const [expanded, setExpanded] = useState<string>()
  if (
    expanded != null &&
    !items.some((item) => item.type === 'submenu' && item.id === expanded)
  )
    setExpanded(undefined)
  const scheme = useThemeScheme() ?? 'light'
  // A deferred group can disappear or replace its actions while the menu stays open.
  // A revoked row may later return as the same immutable object. An Android
  // command must still belong to the presentation in which it was issued.
  const revision = useMemo(() => ({ items }), [items])
  const active = useRef<typeof revision | null>(null)
  useLayoutEffect(() => {
    active.current = revision
    return () => {
      active.current = null
    }
  }, [revision])
  return items.map((item, index) => {
    // Give a restored action a fresh native target as well as a new callback.
    const key = isAndroid
      ? `${'disabled' in item && item.disabled ? 'disabled' : 'enabled'}:${item.id}`
      : item.id
    const isCurrent = () =>
      active.current?.items[index] === item && (!isAndroid || active.current === revision)
    if (item.type === 'deferred')
      return <DeferredRows single={single} key={key} item={item} onDismiss={onDismiss} />
    if ('items' in item) {
      const submenu = item.type === 'submenu'
      const isExpanded = expanded === item.id
      const disclose = (command: 'activate' | 'expand' | 'collapse') => {
        if (!isCurrent()) return
        setExpanded((current) => {
          if (command === 'expand') return item.id
          if (command === 'collapse') return current === item.id ? undefined : current
          return current === item.id ? undefined : item.id
        })
      }
      return (
        <View key={key} role="group" {...(isWeb && { 'aria-label': item.title })}>
          {submenu ? (
            <PresentationButton
              flexDirection="row"
              alignItems="center"
              justifyContent="flex-start"
              testID={item.id}
              role="menuitem"
              accessibilityState={{ expanded: isExpanded }}
              {...(isAndroid && {
                // Android advertises directional actions from expanded state.
                // Handle them here so the children change with the native tag.
                // Keep ordinary clicks on the native, non-coalescing press path.
                accessibilityActions: [{ name: isExpanded ? 'collapse' : 'expand' }],
                onAccessibilityAction: ({ nativeEvent }: AccessibilityActionEvent) => {
                  const command = nativeEvent.actionName
                  if (command === 'expand' || command === 'collapse') disclose(command)
                },
              })}
              onPress={() => disclose('activate')}
            >
              {item.systemImage && <SystemSymbol name={item.systemImage} size={mark} />}
              <Text
                {...row.text}
                flexShrink={1}
                minWidth={0}
                paddingHorizontal="3"
                paddingVertical={vertical}
                color="color"
              >
                {item.title}
              </Text>
              {isAndroid ? (
                // Keep the vertical disclosure independent of the row's RTL layout.
                <View direction="ltr">
                  <ControlSymbol name={isExpanded ? 'up' : 'down'} size={mark} />
                </View>
              ) : (
                <View direction="ltr">
                  <ControlSymbol
                    name={isExpanded ? 'down' : direction === 'rtl' ? 'left' : 'right'}
                    size={14}
                  />
                </View>
              )}
            </PresentationButton>
          ) : item.title ? (
            <Text {...header.text} padding="2" color="color">
              {item.title}
            </Text>
          ) : null}
          {(!submenu || isExpanded) && (
            <MenuRows single={single} items={item.items} onDismiss={onDismiss} />
          )}
        </View>
      )
    }
    const checked = item.state === 'mixed' ? 'mixed' : item.state === 'on'
    // Opaque secondary ink keeps the action legible without darkening the
    // intersections of joined glyphs in Android's text renderer.
    const muted = isAndroid && item.disabled
    const color = item.destructive
      ? presentationPalette[muted ? 'disabledDestructive' : 'destructive'][scheme]
      : muted
        ? systemColorPalettes[scheme].systemSecondaryLabel
        : 'color'
    return (
      <PresentationButton
        flexDirection="row"
        alignItems="center"
        justifyContent="flex-start"
        key={key}
        testID={item.id}
        role={
          (single && item.state !== undefined
            ? process.env.THESTRALUI_TARGET === 'web'
              ? 'menuitemradio'
              : 'radio'
            : process.env.THESTRALUI_TARGET === 'web' && item.state !== undefined
              ? 'menuitemcheckbox'
              : 'menuitem') as 'menuitem'
        }
        aria-checked={item.state === undefined ? undefined : checked}
        aria-disabled={item.disabled}
        accessibilityLabel={item.title}
        accessibilityState={{
          disabled: item.disabled,
          checked: item.state === undefined ? undefined : checked,
        }}
        disabled={item.disabled}
        onPress={() => {
          if (isCurrent() && !item.disabled && onDismiss()) item.onPress()
        }}
      >
        {item.systemImage && <SystemSymbol name={item.systemImage} size={mark} />}
        <Text
          {...row.text}
          flexShrink={1}
          minWidth={0}
          paddingHorizontal="3"
          paddingVertical={vertical}
          color={color}
          opacity={item.disabled && !muted ? 0.5 : 1}
        >
          {item.title}
        </Text>
        {checked && (
          <ControlSymbol name={checked === 'mixed' ? 'minus' : 'check'} size={mark} />
        )}
      </PresentationButton>
    )
  })
}

export function DrawnMenu(props: Parameters<typeof DrawnMenuContent>[0]) {
  if (!useDrawnControl('PullDownButton', 'DrawnMenu')) return null
  return <DrawnMenuContent {...props} />
}

function navigateMenu(event: React.KeyboardEvent<React.ComponentRef<'span'>>) {
  if (
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return
  if (!['Home', 'End', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
  const menu = event.currentTarget
  const rows = Array.from(
    menu.querySelectorAll<React.ComponentRef<'span'>>('[role^="menuitem"]')
  ).filter(
    (row) =>
      !row.matches(':disabled,[aria-disabled="true"]') &&
      row.closest('[role="menu"]') === menu
  )
  if (!rows.length) return
  const index = rows.findIndex((row) => row === menu.ownerDocument.activeElement)
  const next =
    event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? rows.length - 1
        : event.key === 'ArrowUp'
          ? index <= 0
            ? rows.length - 1
            : index - 1
          : (index + 1) % rows.length
  event.preventDefault()
  rows[next].focus()
}

function DrawnMenuContent({
  items,
  single,
  onDismiss,
  header,
  onCommit,
  commitLabel,
  anchorID,
  direction,
  label,
}: Omit<MenuProps, 'onDismiss'> & {
  onDismiss: (selected: boolean) => void
  header?: ReactNode
  onCommit?: () => void
  commitLabel?: string
  direction?: 'ltr' | 'rtl'
  anchorID: string
  label?: string
}) {
  // A preview can lose its action and later regain the same callback. The
  // earlier Android press belongs to the previous grant of that action.
  const preview = useMemo(() => ({ header, onCommit }), [header, onCommit])
  const activePreview = useRef(preview)
  useLayoutEffect(() => {
    activePreview.current = preview
  }, [preview])
  // Presses from different rows can arrive before the portal unmounts.
  const dismissed = useRef(false)
  useLayoutEffect(() => {
    dismissed.current = false
    return () => {
      // Disabling the trigger can remove this menu without an explicit dismissal.
      dismissed.current = true
    }
  }, [])
  const resolvedDirection = useDirection(direction)
  const dismiss = (selected = false) => {
    if (dismissed.current) return false
    dismissed.current = true
    onDismiss(selected)
    return true
  }
  return (
    <Popover
      native
      open
      anchorID={anchorID}
      onOpenChange={(open) => {
        if (!open) dismiss()
      }}
    >
      <Popover.Content aria-label={label} onAccessibilityEscape={() => dismiss()}>
        <ScrollView
          role="menu"
          {...(isWeb && { tabIndex: -1, 'aria-label': label, onKeyDown: navigateMenu })}
          direction={direction}
          flexGrow={0}
          flexShrink={1}
          keyboardShouldPersistTaps="handled"
        >
          {header && onCommit ? (
            <PresentationButton
              accessibilityRole="button"
              accessibilityLabel={commitLabel}
              onPress={() => {
                const active = activePreview.current
                if (
                  (isAndroid
                    ? active === preview
                    : active.header === header && active.onCommit === onCommit) &&
                  dismiss(true)
                )
                  onCommit()
              }}
            >
              {header}
            </PresentationButton>
          ) : (
            header
          )}
          <DirectionProvider dir={resolvedDirection}>
            <MenuRows single={single} items={items} onDismiss={() => dismiss(true)} />
          </DirectionProvider>
        </ScrollView>
      </Popover.Content>
    </Popover>
  )
}
