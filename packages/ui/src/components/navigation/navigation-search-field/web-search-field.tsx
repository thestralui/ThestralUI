import { htmlTemplates } from '../../../styling/html/htmlHosts'
const HostDiv = htmlTemplates.div.type
const HostInput = htmlTemplates.input.type
const HostKbd = htmlTemplates.kbd.type

import { navRadius, navSpace } from '../navigation-stack/navigation-stack.model'
import { useTypography } from '../../../styling/typography/typographyContext'
import { useEffect, useRef, useState } from 'react'
import { useNativeNavigationTheme } from '../navigation-stack/use-native-navigation-theme'
import { NavigationButton } from '../navigation-bar/navigation-button'
import { wideNavigationWidth } from '../navigation-stack/navigation-layout'
import { listenForSearchShortcut } from '../../../runtime/ports/navigation-shortcut'
import {
  blurSearch,
  focusVisibleSearch,
  restoreSearch,
  containsSearchFocus,
  isSearchTarget,
} from '../../../runtime/ports/navigation-focus'
import { searchKey, searchKeyShortcuts } from './search-keys'
import { Text, useWindowDimensions } from '../navigation-stack/navigation-primitives'
import { DrawnSearchField } from '../navigation-stack/stack-fallback'
import type { NavigationSearchFieldProps } from '../navigation-stack/stack-types'

export function WebSearchField(props: NavigationSearchFieldProps) {
  const { width } = useWindowDimensions()
  return width >= wideNavigationWidth ? (
    <SearchRegion {...props} />
  ) : (
    <CompactSearch {...props} />
  )
}

function SearchRegion({
  value,
  label,
  placeholder,
  autoFocus,
  onChangeText,
  onFocusChange,
  onSubmit,
  dismissOnChange,
  testID,
  accessory,
  compact = false,
}: NavigationSearchFieldProps & { compact?: boolean }) {
  const {
    theme: { colors },
    surfaces,
  } = useNativeNavigationTheme()
  const body = useTypography('body')
  const shortcut = useTypography('footnote')
  const action = useTypography('label')
  const input = useRef<React.ComponentRef<'input'>>(null)
  const [focused, setFocused] = useState(false)
  const previousScope = useRef(dismissOnChange)
  useEffect(() => {
    if (previousScope.current !== dismissOnChange) blurSearch(input.current)
    previousScope.current = dismissOnChange
  }, [dismissOnChange])
  useEffect(
    () =>
      listenForSearchShortcut(() => focusVisibleSearch(input.current), searchKey, true),
    []
  )
  function focus(next: boolean) {
    setFocused(next)
    onFocusChange?.(next)
  }
  return (
    <HostDiv
      role="search"
      style={{
        display: 'flex',
        alignItems: 'center',
        columnGap: navSpace.twoAndHalf,
        flexWrap: compact && accessory ? 'wrap' : 'nowrap',
        flex: '0 1 24rem',
        width: compact ? '100%' : '24rem',
        maxWidth: '100%',
        minWidth: 0,
        paddingInline: navSpace.three,
        boxSizing: 'border-box',
        borderRadius: compact ? navRadius.row : navRadius.field,
        border: '1px solid ' + (focused ? colors.text : colors.border),
        outline: focused ? '2px solid ' + colors.text : undefined,
        outlineOffset: 1,
        background: compact ? surfaces.selected : colors.card,
        color: colors.text,
      }}
    >
      <HostInput
        ref={input}
        type="search"
        value={value}
        aria-label={label}
        aria-keyshortcuts={searchKeyShortcuts}
        placeholder={placeholder ?? label}
        autoFocus={autoFocus}
        data-testid={testID}
        onFocus={() => focus(true)}
        onBlur={() => focus(false)}
        onChange={(event) => onChangeText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') onSubmit?.(event.currentTarget.value)
          if (event.key === 'Escape') {
            event.preventDefault()
            blurSearch(event.currentTarget)
          }
        }}
        style={{
          flex: '1 1 8ch',
          minWidth: compact && accessory ? 'min(100%, 8ch)' : 0,
          height: 40,
          color: 'inherit',
          background: 'transparent',
          outline: 0,
          border: 0,
          padding: 0,
          ...body.style,
        }}
      />
      {accessory && (
        <NavigationButton
          accessibilityRole="button"
          accessibilityLabel={accessory.label}
          testID={accessory.id}
          onPress={accessory.onPress}
          style={{
            flexDirection: 'row',
            gap: navSpace.one,
            paddingHorizontal: navSpace.oneAndHalf,
            minHeight: 42,
          }}
        >
          {typeof accessory.icon === 'function'
            ? accessory.icon(navSpace.five)
            : accessory.icon}
          <Text {...action.textProps} style={[action.style, { color: colors.text }]}>
            {accessory.label}
          </Text>
        </NavigationButton>
      )}
      {!compact && (
        <HostKbd
          aria-hidden="true"
          style={{
            paddingBlock: navSpace.pixel,
            paddingInline: navSpace.oneAndHalf,
            borderRadius: navRadius.key,
            border: '1px solid ' + colors.border,
            background: surfaces.hover,
            color: colors.text,
            ...shortcut.style,
          }}
        >
          {searchKey}
        </HostKbd>
      )}
    </HostDiv>
  )
}

function CompactSearch({
  dismissLabel,
  dismissTestID,
  dismissOnChange,
  onChangeText,
  onFocusChange,
  ...field
}: NavigationSearchFieldProps) {
  const { theme } = useNativeNavigationTheme()
  const action = useTypography('label')
  const group = useRef<React.ComponentRef<'div'>>(null)
  const previousScope = useRef(dismissOnChange)
  const editing = useRef(false)
  const restoringFocus = useRef(false)
  const [showDismiss, setShowDismiss] = useState(false)

  function notify(focused: boolean) {
    if (editing.current === focused) return
    editing.current = focused
    onFocusChange?.(focused)
  }
  function activate() {
    if (restoringFocus.current) return
    setShowDismiss(true)
    notify(true)
  }
  function dismiss() {
    restoringFocus.current = true
    restoreSearch(group.current)
    restoringFocus.current = false
    setShowDismiss(false)
    notify(false)
  }
  useEffect(() => {
    if (previousScope.current !== dismissOnChange) setShowDismiss(false)
    previousScope.current = dismissOnChange
  }, [dismissOnChange])

  return (
    <HostDiv
      ref={group}
      style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        paddingInlineEnd: showDismiss && dismissLabel ? navSpace.four : 0,
      }}
      onFocusCapture={(event) => {
        // Revealing Close changes the row width. A press on an accessory must
        // stay on that same button until the pointer is released.
        if (isSearchTarget(group.current, event.target)) activate()
      }}
      onBlurCapture={(event) => {
        if (containsSearchFocus(event.currentTarget, event.relatedTarget)) return
        setShowDismiss(false)
        notify(false)
      }}
      onPointerDownCapture={(event) => {
        if (isSearchTarget(group.current, event.target)) activate()
      }}
      onKeyDownCapture={(event) => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        event.stopPropagation()
        dismiss()
      }}
    >
      <HostDiv
        style={{
          flex: '1 1 min(100%, 12rem)',
          minWidth: 0,
          ...(field.accessory && {
            paddingBlock: navSpace.oneAndHalf,
            paddingInline: navSpace.four,
          }),
        }}
      >
        {field.accessory ? (
          <SearchRegion
            {...field}
            compact
            dismissOnChange={dismissOnChange}
            onChangeText={onChangeText}
          />
        ) : (
          <DrawnSearchField
            {...field}
            dismissOnChange={dismissOnChange}
            onChangeText={(value) => {
              activate()
              onChangeText(value)
            }}
          />
        )}
      </HostDiv>
      {showDismiss && dismissLabel && (
        <NavigationButton
          accessibilityRole="button"
          accessibilityLabel={dismissLabel}
          testID={dismissTestID}
          onPress={dismiss}
          style={{ paddingLeft: navSpace.three, paddingRight: navSpace.three }}
        >
          <Text
            {...action.textProps}
            style={[action.style, { color: theme.colors.text }]}
          >
            {dismissLabel}
          </Text>
        </NavigationButton>
      )}
    </HostDiv>
  )
}
