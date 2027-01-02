'use client'

import { formatControlMessage } from '@thestralui/core/messages'
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useStatus } from '../../../behaviors/accessibility/use-status'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useControllableState } from '../../../hooks/use-controllable-state'
import { useDirection } from '../../../hooks/use-direction'
import { isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { FieldBoundary } from '../../forms/field/field-boundary'
import { useValueField } from '../../forms/field/use-value-field'
import { toggleSelectedValue } from '../../forms/select/select.model'
import { pageRange } from '../../navigation/page-indicator/page-indicator.model'
import { Pagination } from '../../navigation/pagination/pagination.parts'
import { performHaptic } from '../../surfaces/glass/system-appearance'
import {
  cleanSelection,
  columnLayout,
  sortedRows,
  togglePage,
  uniqueRows,
  type Sort,
  type TableRow,
  type TableValue,
} from './data-table.model'
import type { Column, DataTableProps } from './data-table.types'
import { Grid } from './grid'

type Target = { focus(): void }
type Selection<T> = DataTableProps<T> & { selection: 'single' | 'multiple' }
type Binding = ReturnType<typeof useValueField<TableValue, Target>>
export type Table<T> = ReturnType<typeof useTable<T>>
export type Selector = {
  id?: string
  label: string
  testID?: string
  checked: boolean | 'mixed'
  disabled: boolean
  onPress: () => void
  target?: (node: Target | null) => void
}

export function DataTable<T>(props: DataTableProps<T>) {
  const source = useMemo(
    () =>
      uniqueRows(
        props.rows,
        props.getRowId,
        props.isRowDisabled,
        process.env.NODE_ENV !== 'production'
      ),
    [props.rows, props.getRowId, props.isRowDisabled]
  )
  if (props.selection === 'single' || props.selection === 'multiple') {
    return <Selectable key={props.selection} props={props} source={source} />
  }
  return <TableView props={props} rows={source.rows} />
}

function Selectable<T>({
  props,
  source,
}: {
  props: Selection<T>
  source: ReturnType<typeof uniqueRows<T>>
}) {
  const pruning = useRef(false)
  const controlled = props.value !== undefined
  // Only a complete local data set proves that a selected ID was deleted.
  const ids =
    props.manual || props.loading || props.error || controlled ? undefined : source.ids
  const value = useMemo(
    () => (props.value === undefined ? undefined : cleanSelection(props.value)),
    [props.value]
  )
  const field = useValueField<TableValue, Target>(
    {
      ...props,
      value,
      defaultValue: cleanSelection(
        props.defaultValue ?? (props.selection === 'multiple' ? [] : null),
        ids
      ),
      // Row actions enforce readOnly. Local data reconciliation must still run.
      readOnly: false,
      onValueChange(next) {
        if (pruning.current) return
        if (props.selection === 'single' && !Array.isArray(next))
          props.onValueChange?.(next)
        if (props.selection === 'multiple' && Array.isArray(next))
          props.onValueChange?.(next)
      },
    },
    null,
    {
      equals: (a, b) =>
        a === b ||
        (Array.isArray(a) &&
          Array.isArray(b) &&
          a.length === b.length &&
          a.every((id, i) => id === b[i])),
      onAccept() {
        if (!pruning.current && !isWeb) performHaptic('selection')
      },
    }
  )
  useIsomorphicLayoutEffect(() => {
    if (!ids || field.disabled) return
    const next = cleanSelection(field.value, ids)
    if (next === field.value) return
    pruning.current = true
    try {
      field.setValue(next)
    } finally {
      pruning.current = false
    }
  }, [ids, field.value, field.disabled, field.setValue])
  return (
    <FieldBoundary>
      <TableView props={props} rows={source.rows} field={field} />
    </FieldBoundary>
  )
}

function useTable<T>(props: DataTableProps<T>, rows: TableRow<T>[], field?: Binding) {
  const { manual, loading, error, label, testID, selection } = props
  const disabled = field?.disabled ?? !!props.disabled
  const pending = !!(loading || error)
  const system = useLook(props.native)
  const direction = useDirection(props.direction)
  const locale = props.locale ?? pageLanguage?.()
  const text = useControlTypography(props.typographyRole ?? 'body')
  const numbers = useMemo(() => numberFormat({}, locale), [locale])
  const count = manual
    ? Math.max(0, Number.isFinite(props.rowCount) ? Math.trunc(props.rowCount) : 0)
    : rows.length
  const size = Number.isFinite(props.pageSize)
    ? Math.min(100, Math.max(1, Math.trunc(props.pageSize!)))
    : 25
  const [page, requestPage] = useControllableState({
    prop: props.page,
    defaultProp: props.defaultPage ?? 0,
    preventUpdate: disabled,
    notifyOnEdit: true,
    onChange: props.onPageChange,
  })
  const [sort, requestSort] = useControllableState<Sort | null>({
    prop: props.sort,
    defaultProp: props.defaultSort ?? null,
    preventUpdate: disabled,
    notifyOnEdit: true,
    onChange: props.onSortChange,
  })
  const { index, total } = pageRange(Math.ceil(count / size), page)
  const selecting = !!field
  const layout = useMemo(
    () => columnLayout(props.columns, selecting, process.env.NODE_ENV !== 'production'),
    [props.columns, selecting]
  )
  const ordered = useMemo(
    () => (manual ? rows : sortedRows(rows, layout.columns, sort, locale)),
    [manual, rows, layout, sort, locale]
  )
  const start = index * size
  const visible = pending ? [] : manual ? ordered : ordered.slice(start, start + size)
  const first = visible.length ? start + 1 : 0
  const last = visible.length ? start + visible.length : 0
  const enabled = visible.filter((row) => !row.disabled).map((row) => row.id)
  const value = field?.value
  const values = Array.isArray(value)
    ? value
    : value === null || value === undefined
      ? []
      : [value]
  const selected = new Set(values)
  const focusId = enabled.find((id) => selected.has(id)) ?? enabled[0]
  const amount = enabled.filter((id) => selected.has(id)).length
  const sortLabel = useLeafMessage('table.sort', 'Sort by {column}')
  const selectLabel = useLeafMessage('table.selectRow', 'Select {label}')
  const selectPage = useLeafMessage('table.selectPage', 'Select this page')
  const ascending = useLeafMessage('table.ascending', 'Ascending')
  const descending = useLeafMessage('table.descending', 'Descending')
  const unsorted = useLeafMessage('table.unsorted', 'Unsorted')
  const busy = useLeafMessage('kit.loading', 'Loading')
  const empty = useLeafMessage('kit.empty', 'Nothing here', undefined, props.emptyText)
  const message = error || (loading ? busy : !visible.length ? empty : undefined)
  const range = useLeafMessage('table.range', '{first} to {last} of {total}', {
    first: numbers.format(first),
    last: numbers.format(last),
    total: numbers.format(count),
  })
  function heading(column: Column<T>) {
    const order = sort?.column === column.id ? sort.direction : undefined
    return {
      order,
      symbol:
        order === 'ascending'
          ? ('up' as const)
          : order === 'descending'
            ? ('down' as const)
            : undefined,
      state:
        order === 'ascending'
          ? ascending
          : order === 'descending'
            ? descending
            : unsorted,
      label: formatControlMessage(sortLabel, { column: column.header }),
      onPress() {
        if (disabled) return
        requestSort(
          order === 'descending'
            ? null
            : { column: column.id, direction: order ? 'descending' : 'ascending' }
        )
        if (index !== 0) requestPage(0)
      },
    }
  }
  function selector(row?: TableRow<T>): Selector | undefined {
    if (!field || (!row && selection !== 'multiple')) return
    const blocked =
      disabled || !!props.readOnly || pending || (row ? row.disabled : !enabled.length)
    const target = selection === 'multiple' ? !row : row?.id === focusId
    return {
      id: row?.id,
      testID: testID && testID + (row ? '-select-' + row.id : '-select-page'),
      label: row
        ? formatControlMessage(selectLabel, { label: props.getRowLabel(row.data) })
        : selectPage,
      checked: row
        ? selected.has(row.id)
        : amount > 0 && amount === enabled.length
          ? true
          : amount
            ? 'mixed'
            : false,
      disabled: blocked,
      target: target
        ? (node) => {
            field.controlRef.current = node
          }
        : undefined,
      onPress() {
        if (blocked) return
        field.setValue(
          !row
            ? togglePage(values, enabled)
            : selection === 'single'
              ? row.id
              : toggleSelectedValue('multiple', values, row.id)
        )
      },
    }
  }
  return {
    props,
    layout,
    visible,
    heading,
    selector,
    disabled,
    system,
    direction,
    label,
    text,
    index,
    total,
    range,
    message,
    requestPage,
    pending,
    testID,
    selection,
    selecting,
  }
}

function TableView<T>({
  props,
  rows,
  field,
}: {
  props: DataTableProps<T>
  rows: TableRow<T>[]
  field?: Binding
}) {
  const table = useTable(props, rows, field)
  const {
    direction,
    system,
    testID,
    message,
    range,
    disabled,
    index,
    total,
    requestPage,
    pending,
    label,
  } = table
  const status = useStatus(message ?? range)
  const focus = useRef(false)
  const editor = field?.editorProps
  const [width, setWidth] = useState(0)
  const content: ReactNode = <Grid table={table} width={width} />
  return (
    <View
      direction={direction}
      style={props.style}
      testID={testID}
      gap={12}
      minWidth={0}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      {...(editor && {
        id: editor.id,
        'aria-invalid': editor['aria-invalid'],
        'aria-describedby': editor['aria-describedby'],
        'aria-labelledby': editor['aria-labelledby'],
        'aria-label': label,
        onFocus: () => {
          focus.current = true
          field?.onFocus()
        },
        onBlur: () => {
          focus.current = false
          queueMicrotask(() => {
            if (!focus.current) field?.onBlur()
          })
        },
      })}
    >
      {content}
      {message ? (
        <Text {...table.text.text} color="color">
          {message}
        </Text>
      ) : (
        <Text color="color" textAlign="center" testID={testID && testID + '-range'}>
          {isWeb ? <bdi>{range}</bdi> : range}
        </Text>
      )}
      <Pagination
        label={label}
        page={index}
        pageCount={total}
        onPageChange={requestPage}
        direction={direction}
        locale={props.locale}
        native={system}
        disabled={disabled || pending}
        testID={testID && testID + '-pages'}
      />
      {status}
    </View>
  )
}
