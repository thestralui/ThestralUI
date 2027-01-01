import { Fragment, useMemo, useState } from 'react'
import { useActiveItem } from '../../../behaviors/collection/active-item'
import { useListWindow } from '../../../behaviors/collection/window'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { isIos, isWeb } from '../../../runtime/environment'
import { getStyleTags } from '../../../runtime/ports/wrapStyleTags'
import { useHighContrast } from '../../../styling/theme/useHighContrast'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { ControlSymbol } from '../../media/icon/control-symbol'
import { Button } from '../../actions/button/button.skin'
import { ListItem } from '../../data-display/list-item/list-item.skin'
import { ScrollView } from '../../layout/scroll-view'
import {
  createSelectItemRegistry,
  getInitialActiveIndex,
  getSelectListboxProps,
  getSelectOptionProps,
  type SelectMode,
} from '../select/selection-controller'
import type { Suggestion } from './combobox.model'

const forcedColors = `@media (forced-colors: active) {
  [data-active-option] { outline: 2px solid Highlight; outline-offset: -2px; }
}`

type Result = Suggestion & { id: string; section?: string; shortcut?: string }
export function useResults(
  items: Result[],
  values: string[],
  open: boolean,
  fontSize: number,
  maxHeight: number
) {
  const registry = useMemo(() => {
    const registry = createSelectItemRegistry()
    for (const option of items)
      registry.registerItem({
        value: option.id,
        textValue: option.label,
        disabled: !!option.disabled,
      })
    return registry
  }, [items])
  const active = useActiveItem(items, items[getInitialActiveIndex(registry, values)]?.id)
  const list = useListWindow(
    items,
    open ? active.index : -1,
    Math.max(48, fontSize + 24),
    maxHeight
  )
  return { items, active, list }
}

export function Results({
  results,
  direction,
  id,
  label,
  mode,
  values,
  pick,
  system,
  message,
  loading,
  readOnly,
}: {
  results: ReturnType<typeof useResults>
  direction: 'ltr' | 'rtl'
  id: string
  label: string
  mode: SelectMode
  values: string[]
  pick: (id: string) => void
  system: boolean
  message?: string
  loading?: boolean
  readOnly: boolean
}) {
  const { items, active, list } = results
  const typography = useControlTypography('body')
  const caption = useControlTypography('footnote')
  const highContrast = useHighContrast()
  const align = !isWeb && direction === 'rtl' ? ({ textAlign: 'right' } as const) : {}
  const hasHints = !isWeb && system && items.some((item) => item.shortcut)
  const [hintWidth, setHintWidth] = useState(0)
  const previous = useLeafMessage('kit.previous', 'Previous')
  const next = useLeafMessage('kit.next', 'Next')
  const rows = (
    <>
      {list.rows.map(({ index, gap, onLayout }) => {
        const item = items[index]
        const selected = values.includes(item.id)
        const highlighted = active.index === index
        const onPress = () => pick(item.id)
        const section = item.section && item.section !== items[index - 1]?.section
        const hint = item.shortcut && (
          <Text
            {...caption.text}
            aria-hidden
            {...(hasHints && {
              onLayout: (e) => {
                const width = Math.ceil(e.nativeEvent.layout.width)
                setHintWidth((previous) => Math.max(previous, width))
              },
            })}
            color="color-10"
            flexShrink={1}
            paddingHorizontal={6}
            paddingVertical={2}
            borderRadius={5}
            borderWidth={1}
            borderColor="border-color"
          >
            {item.shortcut}
          </Text>
        )
        return (
          <Fragment key={item.id}>
            {gap > 0 && <View height={gap} aria-hidden />}
            <View onLayout={onLayout}>
              {section && (
                <Text
                  {...caption.text}
                  {...align}
                  color="color-10"
                  paddingHorizontal={hasHints ? 16 : 12}
                  paddingTop={12}
                  paddingBottom={6}
                  fontWeight="600"
                  accessibilityRole="header"
                >
                  {item.section}
                </Text>
              )}
              {system && !isWeb ? (
                <View
                  flexDirection="row"
                  alignItems="center"
                  gap={8}
                  borderColor="border-color"
                  borderBottomWidth={
                    hasHints &&
                    item.section === items[index + 1]?.section &&
                    index + 1 < items.length
                      ? 1
                      : 0
                  }
                >
                  <ListItem
                    native
                    dir={direction}
                    flex={1}
                    title={item.label}
                    testID={item.testID}
                    disabled={!!item.disabled}
                    separator={hasHints ? false : undefined}
                    accessory={selected ? 'checkmark' : 'none'}
                    onPress={onPress}
                  />
                  {hasHints && (
                    <View minWidth={hintWidth} maxWidth="35%" alignItems="flex-end">
                      {hint}
                    </View>
                  )}
                </View>
              ) : (
                <View
                  {...getSelectOptionProps(
                    mode,
                    selected,
                    !!item.disabled,
                    isWeb ? 'web' : 'native'
                  )}
                  id={id + '-' + index}
                  testID={item.testID}
                  aria-setsize={items.length}
                  aria-posinset={index + 1}
                  onPress={onPress}
                  {...(isWeb && {
                    'data-active-option': highlighted ? '' : undefined,
                    onMouseDown: (e) => e.preventDefault(),
                    onMouseEnter: () => active.activate(index),
                  })}
                  flexDirection="row"
                  alignItems="center"
                  gap={8}
                  paddingHorizontal={12}
                  paddingVertical={8}
                  minHeight={48}
                  opacity={item.disabled ? 0.5 : 1}
                  borderRadius={10}
                  borderWidth={highContrast ? 2 : 0}
                  borderColor={highlighted ? 'outline-color' : 'transparent'}
                  backgroundColor={highlighted ? 'color/10' : 'background'}
                >
                  <Text {...typography.text} {...align} flex={1} color="color">
                    {item.label}
                  </Text>
                  {hint}
                  {selected && (
                    <ControlSymbol name="check" size={typography.token.size} />
                  )}
                </View>
              )}
            </View>
          </Fragment>
        )
      })}
      {list.tail > 0 && <View height={list.tail} aria-hidden />}
    </>
  )
  return (
    <>
      {isWeb && getStyleTags([['', '', 'combobox', undefined, [forcedColors]]])}
      <ScrollView
        {...list.scrollProps}
        nestedScrollEnabled
        {...(system && isIos && !hasHints && { borderRadius: 12, overflow: 'hidden' })}
      >
        {isWeb ? (
          <div
            id={id}
            {...getSelectListboxProps(mode)}
            aria-label={label}
            aria-busy={!!loading}
            aria-readonly={readOnly}
          >
            {rows}
          </div>
        ) : (
          rows
        )}
      </ScrollView>
      {message && (
        <Text color="color" {...typography.text}>
          {message}
        </Text>
      )}
      {items.length > 50 && (
        <View flexDirection="row" gap={8} flexWrap="wrap">
          <Button
            native={system}
            disabled={active.index <= 0}
            onPress={() => active.chunk(-1)}
          >
            {previous}
          </Button>
          <Button
            native={system}
            disabled={active.index >= items.length - 1}
            onPress={() => active.chunk(1)}
          >
            {next}
          </Button>
        </View>
      )}
    </>
  )
}
