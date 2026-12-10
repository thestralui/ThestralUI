import { ControlSymbol } from '@thestralui/helpers-thestralui/ControlSymbol'
import { presentationPalette } from './systemColorPalette'
import { useControlTypography } from './useControlTypography'
import { PresentationButton } from './PresentationButton'
import { Text, useThemeScheme, View } from '@thestralui/core'
import { Popover } from '@thestralui/popover'
import { ScrollView } from '@thestralui/scroll-view'
import { type ReactNode, useEffect, useState } from 'react'
import type { MenuItem } from './menuModel'

type MenuProps = { items: readonly MenuItem[]; onDismiss: () => void }

function DeferredRows({
  item,
  onDismiss,
}: {
  item: Extract<MenuItem, { type: 'deferred' }>
  onDismiss: () => void
}) {
  const [rows, setRows] = useState<readonly MenuItem[]>([])
  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(item.load)
      .then(
        (result) => {
          if (active) setRows(result)
        },
        () => {
          if (active) setRows([])
        }
      )
    return () => {
      active = false
    }
  }, [item.load])
  return <MenuRows items={rows} onDismiss={onDismiss} />
}

function MenuRows({ items, onDismiss }: MenuProps) {
  const row = useControlTypography('body')
  const header = useControlTypography('label')
  const [expanded, setExpanded] = useState<string>()
  const destructiveColor = presentationPalette.destructive[useThemeScheme() ?? 'light']
  return items.map((item) => {
    if (item.type === 'deferred')
      return <DeferredRows key={item.id} item={item} onDismiss={onDismiss} />
    if ('items' in item) {
      const submenu = item.type === 'submenu'
      return (
        <View key={item.id} role="group">
          {submenu ? (
            <PresentationButton
              flexDirection="row"
              alignItems="center"
              justifyContent="flex-start"
              testID={item.id}
              role="menuitem"
              accessibilityState={{ expanded: expanded === item.id }}
              onPress={() => setExpanded(expanded === item.id ? undefined : item.id)}
            >
              <Text {...row.text} padding="3" color="color">
                {item.title}
              </Text>
              <ControlSymbol name="right" size={14} />
            </PresentationButton>
          ) : item.title ? (
            <Text {...header.text} padding="2" color="color">
              {item.title}
            </Text>
          ) : null}
          {(!submenu || expanded === item.id) && (
            <MenuRows items={item.items} onDismiss={onDismiss} />
          )}
        </View>
      )
    }
    const checked = item.state === 'mixed' ? 'mixed' : item.state === 'on'
    return (
      <PresentationButton
        flexDirection="row"
        alignItems="center"
        justifyContent="flex-start"
        key={item.id}
        testID={item.id}
        role={
          (process.env.THESTRALUI_TARGET === 'web' && item.state !== undefined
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
          onDismiss()
          item.onPress()
        }}
      >
        <Text
          {...row.text}
          padding="3"
          color={item.destructive ? destructiveColor : 'color'}
          opacity={item.disabled ? 0.5 : 1}
        >
          {item.title}
        </Text>
        {checked && (
          <ControlSymbol name={checked === 'mixed' ? 'minus' : 'check'} size={14} />
        )}
      </PresentationButton>
    )
  })
}

export function DrawnMenu({
  items,
  onDismiss,
  header,
  anchorID,
  label,
}: MenuProps & { header?: ReactNode; anchorID: string; label?: string }) {
  return (
    <Popover
      native
      open
      anchorID={anchorID}
      onOpenChange={(open) => {
        if (!open) onDismiss()
      }}
    >
      <Popover.Content aria-label={label} onAccessibilityEscape={onDismiss}>
        <ScrollView
          role="menu"
          flexGrow={0}
          flexShrink={1}
          keyboardShouldPersistTaps="handled"
        >
          {header}
          <MenuRows items={items} onDismiss={onDismiss} />
        </ScrollView>
      </Popover.Content>
    </Popover>
  )
}
