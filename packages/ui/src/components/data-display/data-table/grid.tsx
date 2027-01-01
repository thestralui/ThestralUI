import { ControlSymbol } from '../../media/icon/control-symbol'
import {
  useId,
  useRef,
  useState,
  type ComponentRef,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { observeScrollPages } from '../../../styling/ports/scroll-host'
import { useTheme } from '../../../styling/theme/useTheme'
import { canSort, selectorWidth } from './data-table.model'
import type { Selector, Table } from './data-table.parts'
import type { Column } from './data-table.types'

function Choice({
  choice,
  system,
  group,
}: {
  choice?: Selector
  system: boolean
  group?: string
}) {
  if (!choice) return null
  const { checked, disabled, label, onPress, testID, target } = choice
  if (system || group)
    return (
      <input
        type={group ? 'radio' : 'checkbox'}
        name={group}
        value={choice.id}
        checked={checked === true}
        aria-label={label}
        data-testid={testID}
        disabled={disabled}
        ref={(node) => {
          if (node) node.indeterminate = checked === 'mixed'
          target?.(node)
        }}
        onChange={onPress}
        style={{
          width: 20,
          height: 20,
          margin: 8,
          ...(!system && {
            appearance: 'none',
            borderRadius: '50%',
            border: '1px solid currentColor',
            color: 'inherit',
            background: checked
              ? 'radial-gradient(circle, Highlight 48%, transparent 52%)'
              : 'transparent',
            cursor: disabled ? 'default' : 'pointer',
          }),
        }}
      />
    )
  return (
    <button
      role="checkbox"
      type="button"
      ref={target}
      aria-label={label}
      aria-checked={checked}
      data-testid={testID}
      disabled={disabled}
      onClick={onPress}
      style={{
        width: 36,
        height: 36,
        background: 'transparent',
        border: 0,
        color: 'inherit',
        cursor: disabled ? 'default' : 'pointer',
      }}
    >
      <span
        aria-hidden
        style={{
          display: 'inline-grid',
          placeItems: 'center',
          height: 19,
          width: 19,
          border: '1px solid currentColor',
          borderRadius: 5,
          background: checked ? 'Highlight' : 'transparent',
          color: checked ? 'HighlightText' : 'inherit',
        }}
      >
        {checked && (
          <ControlSymbol
            name={checked === 'mixed' ? 'minus' : 'check'}
            color="currentColor"
            size={14}
          />
        )}
      </span>
    </button>
  )
}

export function Grid<T>({ table, width: available }: { table: Table<T>; width: number }) {
  const {
    label,
    layout,
    selector,
    heading,
    visible,
    selecting,
    selection,
    disabled,
    system,
    direction,
    testID,
  } = table
  const theme = useTheme()
  const background = theme.background?.get() ?? 'Canvas'
  const border = '1px solid ' + (theme['border-color']?.get() ?? 'currentColor')
  const groupId = useId()
  const group = selection === 'single' ? groupId : undefined
  // Retain the native table and allow horizontal scrolling when the two
  // sticky bands would mask the center cells, including their focus rings.
  const large = useAccessibleLayout()
  const narrow =
    large || (available > 0 && available - layout.leading - layout.trailing < 96)
  const viewport = useRef<ComponentRef<'div'>>(null)
  const content = useRef<ComponentRef<'table'>>(null)
  const [overflow, setOverflow] = useState(false)
  useIsomorphicLayoutEffect(() => {
    if (!viewport.current || !content.current) return
    return observeScrollPages(
      viewport.current,
      content.current,
      true,
      true,
      true,
      (pages) => setOverflow(pages > 1)
    )
  }, [direction])
  const mark = Math.max(12, Math.round(table.text.token.size * 0.75))
  function cell(column?: Column<T>): CSSProperties {
    const pin = column ? (narrow ? undefined : column.pin) : 'start'
    const offset = column ? layout.offsets.get(column.id) : 0
    const width = column ? layout.width(column) : selectorWidth
    return {
      boxSizing: 'border-box',
      width,
      minWidth: width,
      maxWidth: column ? undefined : width,
      padding: column ? '12px 8px' : '4px',
      textAlign: column?.align ?? (column ? 'start' : 'center'),
      borderBottom: border,
      fontVariantNumeric: column?.align === 'end' ? 'tabular-nums' : undefined,
      overflowWrap: 'normal',
      wordBreak: 'normal',
      verticalAlign: 'middle',
      backgroundColor: background,
      position: pin ? 'sticky' : undefined,
      zIndex: pin ? 1 : undefined,
      insetInlineStart: pin === 'start' ? offset : undefined,
      insetInlineEnd: pin === 'end' ? offset : undefined,
    }
  }
  const tableWidth = layout.columns.reduce(
    (n, c) => n + layout.width(c),
    selecting ? selectorWidth : 0
  )
  return (
    <div
      ref={viewport}
      style={{
        position: 'relative',
        width: 'fit-content',
        alignSelf: 'center',
        maxWidth: '100%',
        overflowX: 'auto',
        color: theme.color?.get(),
        border,
        borderRadius: 12,
      }}
      dir={direction}
    >
      <table
        ref={content}
        aria-busy={!!table.props.loading}
        style={{
          // Auto layout respects each cell’s longest word even at large text sizes.
          tableLayout: 'auto',
          width: tableWidth,
          borderSpacing: 0,
          fontSize: table.text.token.size,
          lineHeight: 1.4,
          color: 'inherit',
        }}
      >
        <caption style={{ textAlign: 'start', fontWeight: 600 }}>
          <span
            style={{
              position: 'sticky',
              insetInlineStart: 0,
              display: 'flex',
              width: overflow && available ? available - 2 : 'auto',
              boxSizing: 'border-box',
              padding: 12,
              gap: 8,
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            {label}
            {overflow && (
              <span
                aria-hidden
                data-testid={testID && testID + '-scroll-hint'}
                style={{ display: 'inline-flex', direction: 'ltr', opacity: 0.7 }}
              >
                <ControlSymbol name="left" size={mark} />
                <ControlSymbol name="minus" size={mark} />
                <ControlSymbol name="right" size={mark} />
              </span>
            )}
          </span>
        </caption>
        <thead>
          <tr>
            {selecting && (
              <th scope="col" style={cell()}>
                <Choice system={system} group={group} choice={selector()} />
              </th>
            )}
            {layout.columns.map((c) => {
              const sort = heading(c)
              const contents: ReactNode = canSort(c) ? (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={sort.onPress}
                  data-testid={testID && testID + '-sort-' + c.id}
                  aria-label={sort.label}
                  title={sort.state}
                  style={{
                    font: 'inherit',
                    display: 'inline-flex',
                    alignItems: 'center',
                    flexDirection: c.align === 'end' ? 'row-reverse' : 'row',
                    gap: '0.2em',
                    paddingInline: 0,
                    borderInlineWidth: 0,
                    textAlign: 'inherit',
                    color: 'inherit',
                    textDecoration: sort.order ? undefined : 'underline dotted',
                    textUnderlineOffset: 4,
                    minWidth: 'min-content',
                    overflowWrap: 'normal',
                    wordBreak: 'normal',
                    cursor: disabled ? 'default' : 'pointer',
                    ...(!system && { border: 0, background: 'transparent', padding: 0 }),
                  }}
                >
                  <span>{c.header}</span>
                  <span
                    aria-hidden
                    style={{ display: 'inline-flex', flexShrink: 0, width: mark }}
                  >
                    {sort.symbol && <ControlSymbol name={sort.symbol} size={mark} />}
                  </span>
                </button>
              ) : (
                c.header
              )
              return (
                <th key={c.id} scope="col" style={cell(c)} aria-sort={sort.order}>
                  {contents}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {visible.map((row) => (
            <tr key={row.id} aria-disabled={row.disabled || undefined}>
              {selecting && (
                <td style={cell()}>
                  <Choice choice={selector(row)} group={group} system={system} />
                </td>
              )}
              {layout.columns.map((c) => (
                <td key={c.id} style={cell(c)}>
                  {c.renderCell ? c.renderCell(row.data) : c.text(row.data)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
