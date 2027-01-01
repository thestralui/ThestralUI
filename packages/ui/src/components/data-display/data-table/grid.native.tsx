import { useState, type ReactNode } from 'react'
import { useWindowDimensions } from '../../../hooks/use-window-dimensions'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import { Checkbox } from '../../forms/checkbox/checkbox.skin'
import { RadioGroup } from '../../forms/radio-group/radio-group.skin'
import { ScrollView } from '../../layout/scroll-view'
import { ControlSymbol } from '../../media/icon/control-symbol'
import { canSort, selectorWidth, type TableRow } from './data-table.model'
import type { Selector, Table } from './data-table.parts'
import type { Column } from './data-table.types'

function Choice({
  choice,
  system,
  single,
}: {
  choice?: Selector
  system: boolean
  single: boolean
}) {
  if (!choice) return null
  const { id, label, checked, target, testID, disabled, onPress } = choice
  if (single && id)
    return (
      <RadioGroup native={system} value={checked ? id : ''} onValueChange={onPress}>
        <RadioGroup.Item
          value={id}
          testID={testID}
          accessibilityLabel={label}
          disabled={disabled}
          ref={target}
        >
          <RadioGroup.Indicator />
        </RadioGroup.Item>
      </RadioGroup>
    )
  return (
    <Checkbox
      native={system}
      testID={testID}
      accessibilityLabel={label}
      ref={target}
      checked={checked === 'mixed' ? 'indeterminate' : checked}
      disabled={disabled}
      onCheckedChange={onPress}
    >
      {system ? null : (
        <Checkbox.Indicator>
          <ControlSymbol name={checked === 'mixed' ? 'minus' : 'check'} size={16} />
        </Checkbox.Indicator>
      )}
    </Checkbox>
  )
}

function rowLabel<T>(table: Table<T>, row: TableRow<T>) {
  return [
    table.props.getRowLabel(row.data),
    ...table.layout.columns.map((c) => c.header + ', ' + c.text(row.data)),
  ].join('. ')
}

function textAlign<T>(table: Table<T>, column: Column<T>) {
  const align = column.align ?? 'start'
  return align === 'center'
    ? 'center'
    : (align === 'start') === (table.direction === 'ltr')
      ? 'left'
      : 'right'
}

function heading<T>(table: Table<T>, column: Column<T>) {
  if (!canSort(column))
    return (
      <Text {...table.text.text} color="color" textAlign={textAlign(table, column)}>
        {column.header}
      </Text>
    )
  const sort = table.heading(column)
  return (
    <Button
      native={table.system}
      disabled={table.disabled}
      testID={table.testID && table.testID + '-sort-' + column.id}
      accessibilityLabel={sort.label + ', ' + sort.state}
      variant="plain"
      alignSelf={
        column.align === 'end'
          ? 'flex-end'
          : column.align === 'center'
            ? 'center'
            : 'flex-start'
      }
      paddingHorizontal={0}
      icon={column.align === 'end' ? sort.symbol : undefined}
      iconAfter={column.align === 'end' ? undefined : sort.symbol}
      onPress={sort.onPress}
    >
      {column.header}
    </Button>
  )
}

function data<T>(table: Table<T>, column: Column<T>, row: TableRow<T>): ReactNode {
  if (column.renderCell) {
    const cell = column.renderCell(row.data)
    if (typeof cell !== 'string' && typeof cell !== 'number') return cell
    return (
      <Text {...table.text.text} color="color" textAlign={textAlign(table, column)}>
        {cell}
      </Text>
    )
  }
  return (
    <Text {...table.text.text} color="color" textAlign={textAlign(table, column)}>
      {column.text(row.data)}
    </Text>
  )
}

function Records<T>({ table }: { table: Table<T> }) {
  const { layout, system, visible, selection, selector, testID } = table
  const columns = [...layout.start, ...layout.end, ...layout.center]
  const caption = useControlTypography('footnote')
  const large = useAccessibleLayout()
  const { height } = useWindowDimensions()
  return (
    <View testID={testID && testID + '-records'} gap={8}>
      <View flexDirection="row" flexWrap="wrap" gap={8} alignItems="center">
        <Choice choice={selector()} single={false} system={system} />
        {columns.filter(canSort).map((c) => (
          <View key={c.id} maxWidth="100%">
            {heading(table, c)}
          </View>
        ))}
      </View>
      <ScrollView
        maxHeight={large ? Math.max(320, height * 0.6) : 320}
        nestedScrollEnabled
      >
        {visible.map((row) => (
          <View
            key={row.id}
            flexDirection="row"
            alignItems="flex-start"
            paddingVertical={12}
            gap={8}
            borderBottomWidth={1}
            borderColor="border-color"
          >
            <Choice
              choice={selector(row)}
              single={selection === 'single'}
              system={system}
            />
            <View
              accessible
              accessibilityLabel={rowLabel(table, row)}
              flex={1}
              flexDirection="row"
              flexWrap="wrap"
              gap={8}
            >
              {columns.map((c) => (
                <View
                  key={c.id}
                  flexBasis={c.pin && !large ? 96 : '100%'}
                  flexGrow={1}
                  maxWidth="100%"
                  gap={2}
                >
                  <Text
                    color="color-10"
                    fontWeight="600"
                    {...caption.text}
                    textAlign={textAlign(table, c)}
                  >
                    {c.header}
                  </Text>
                  {data(table, c, row)}
                </View>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  )
}

// Reserve the native button's insets and sort mark before deciding how much
// room the unpinned band has. Its width must stay stable as sorting changes.
function cellWidth<T>(table: Table<T>, column: Column<T>) {
  return Math.max(table.layout.width(column), canSort(column) ? 144 : 0)
}

function Bands<T>({ table }: { table: Table<T> }) {
  const { layout, visible, selector, selection, selecting, system } = table
  const [heights, setHeights] = useState<Map<string, number>>(new Map())
  const [measured] = useState(() => new Map<string, Map<string, number>>())
  const first = layout.columns[0]
  function band(name: 'start' | 'center' | 'end', columns: Column<T>[]) {
    const selectors = selecting && name === 'start'
    if (!selectors && !columns.length) return null
    function rowView(row?: TableRow<T>) {
      const key = row?.id ?? ''
      // Measure the natural, wrapping contents separately from the synchronized
      // outer height. A narrower font or shorter replacement row can shrink too.
      return (
        <View
          key={key}
          justifyContent="center"
          minHeight={heights.get(key) ?? 48}
          borderBottomWidth={1}
          borderColor="border-color"
        >
          <View
            flexDirection="row"
            alignItems="center"
            minHeight={48}
            onLayout={(e) => {
              const height = Math.ceil(e.nativeEvent.layout.height) + 1
              const cells = measured.get(key) ?? new Map<string, number>()
              cells.set(name, height)
              measured.set(key, cells)
              const max = Math.max(...cells.values())
              setHeights((old) =>
                old.get(key) === max ? old : new Map(old).set(key, max)
              )
            }}
          >
            {selectors && (
              <View width={selectorWidth} alignItems="center">
                <Choice
                  choice={selector(row)}
                  single={selection === 'single'}
                  system={system}
                />
              </View>
            )}
            {columns.map((c) => (
              <View
                key={c.id}
                width={cellWidth(table, c)}
                paddingHorizontal={8}
                paddingVertical={8}
                accessible={row ? c === first : undefined}
                importantForAccessibility={
                  row && c !== first ? 'no-hide-descendants' : 'auto'
                }
                accessibilityElementsHidden={!!row && c !== first}
                accessibilityLabel={row && c === first ? rowLabel(table, row) : undefined}
              >
                {row ? data(table, c, row) : heading(table, c)}
              </View>
            ))}
          </View>
        </View>
      )
    }
    return (
      <View>
        {rowView()}
        {visible.map(rowView)}
      </View>
    )
  }
  return (
    <ScrollView maxHeight={420} nestedScrollEnabled>
      <View flexDirection="row" alignItems="flex-start">
        {band('start', layout.start)}
        {layout.center.length > 0 && (
          <ScrollView
            horizontal
            nestedScrollEnabled
            showsHorizontalScrollIndicator
            flex={1}
          >
            {band('center', layout.center)}
          </ScrollView>
        )}
        {band('end', layout.end)}
      </View>
    </ScrollView>
  )
}

export function Grid<T>({ table, width }: { table: Table<T>; width: number }) {
  const large = useAccessibleLayout()
  const pinned = table.layout.columns.reduce(
    (sum, c) => sum + (c.pin ? cellWidth(table, c) : 0),
    table.selecting ? selectorWidth : 0
  )
  const bands = table.layout.columns.map((c) => [c.id, c.pin, cellWidth(table, c)])
  const compact = large || (width > 0 && width - pinned < 96)
  return (
    <View gap={8}>
      <Text {...table.text.text} accessibilityRole="header" color="color">
        {table.label}
      </Text>
      {compact ? (
        <Records table={table} />
      ) : (
        <Bands
          key={JSON.stringify([width, table.text.token.lineHeight, bands])}
          table={table}
        />
      )}
    </View>
  )
}
