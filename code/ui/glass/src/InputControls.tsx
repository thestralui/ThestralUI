'use client'

import { ControlSymbol } from '@thestralui/helpers-thestralui/ControlSymbol'
import { formatControlMessage } from './formatControlMessage'
import { useControlTypography } from './useControlTypography'
import { View, useMessages, getStyleTags, html, useThemeScheme } from '@thestralui/core'
import { useDirection } from '@thestralui/use-direction'
import { useId, useState, type KeyboardEvent, type ReactNode } from 'react'
import { inputRange } from './inputControlModel'
import type {
  SystemColorWellProps,
  SystemDatePickerProps,
  SystemPickerProps,
  SystemSegmentedControlProps,
  SystemSliderProps,
  SystemStepperProps,
  SystemToggleProps,
} from './inputControlTypes'

const styles = `
.t-input-control { display:flex; align-items:center; flex-wrap:wrap; gap:.5em; min-width:0; max-width:100%; color:CanvasText; --control-line:color-mix(in srgb, CanvasText 32%, Canvas); --control-bg:color-mix(in srgb, CanvasText 6%, Canvas); }
.t-input-control :is(input,select,button) { box-sizing:border-box; max-width:100%; min-width:0; margin:0; font:inherit; color:inherit; accent-color:var(--accent,Highlight); cursor:pointer; }
/* Only exposed field edges and the empty rail need the stronger line. */
.t-input-control .field:not([size]),.t-input-control input[type=range] { --control-line:light-dark(color-mix(in srgb,CanvasText 43.2%,Canvas),color-mix(in srgb,CanvasText 36%,Canvas)); }
.t-input-control .field,.t-input-control button { min-height:2.5em; border-radius:.5em; border:1px solid var(--control-line); padding:.35em .7em; background:Canvas; }
.t-input-control select.field:not([size]) { appearance:menulist-button; min-height:max(2.75rem,2.5em); padding-inline:min(.7em,.5rem); text-overflow:ellipsis; }
.t-input-control select.field[size] { width:100%; height:7.25em; padding:.3em; border:0; background:var(--control-bg); text-align:center; scrollbar-width:thin; }
.t-input-control select.field[size] option { padding:.46em .25em; border-radius:.45em; }
.t-input-control select.field[size] option:checked { background:linear-gradient(var(--control-line),var(--control-line)); color:CanvasText; }
.t-input-control .field:hover:enabled,.t-input-control button:hover:enabled { background:var(--control-bg); border-color:currentColor; }
.t-input-control :is(input,select,button):focus-visible,.t-input-control input:is([type=date],[type=time],[type=datetime-local]):focus,.t-input-control .segments label:has(input:focus-visible) { outline:2px solid var(--outline-color,Highlight); outline-offset:2px; }
.t-input-control :disabled,.t-input-control label:has(:disabled) { opacity:.55; cursor:default; }
.t-input-control .inline-options { display:flex; flex-direction:column; width:100%; min-width:0; }
.t-input-control .inline-options label { display:flex; align-items:center; gap:.65em; min-height:2.75rem; padding:.3em .45em; border-radius:.4em; cursor:pointer; }
.t-input-control .inline-options label:hover:has(:enabled) { background:var(--control-bg); }
.t-input-control .inline-options label:has(:focus-visible) { outline:2px solid var(--outline-color,currentColor); outline-offset:-2px; }
.t-input-control .inline-options input { flex:none; accent-color:var(--accent,currentColor); }
.t-input-control .segments { display:inline-flex; flex-wrap:wrap; gap:2px; padding:3px; margin:0; min-width:0; max-width:100%; border:1px solid var(--control-line); border-radius:.65em; background:var(--control-bg); }
.t-input-control .segments label { position:relative; isolation:isolate; box-sizing:border-box; display:grid; place-content:center; flex:1 1 auto; min-height:2rem; text-align:center; border-radius:.4em; padding:.25em .75em; cursor:pointer; overflow-wrap:anywhere; }
.t-input-control .segments label:has(:checked) { color:CanvasText; }
.t-input-control .segments label:has(:checked)::before { content:""; position:absolute; inset:0; z-index:-1; border-radius:inherit; background:light-dark(white,color-mix(in srgb,CanvasText 24%,Canvas)); box-shadow:0 1px 3px #0004,0 0 0 1px color-mix(in srgb,CanvasText 16%,transparent); transform-origin:top left; }
.t-input-control .segments label:hover:has(:enabled):not(:has(:checked)) { background:color-mix(in srgb,CanvasText 10%,Canvas); }
.t-input-control .segments.full-width { box-sizing:border-box; display:flex; width:100%; border-radius:2em; }
.t-input-control .segments.full-width label { flex:1 1 0; min-inline-size:min-content; max-inline-size:100%; overflow-wrap:break-word; border-radius:2em; }
.t-input-control .segments.full-width label:has(:checked) { color:Canvas; }
.t-input-control .segments.full-width label:has(:checked)::before { background:CanvasText; }
@media (max-width:47.99rem) { .t-input-control .segments label { min-height:1.75rem; } }
@media (prefers-reduced-motion:no-preference) { .t-input-control .segments label[data-from-segment]:has(:checked)::before { animation:t-input-segment-slide .16s ease-out; } }
@keyframes t-input-segment-slide { from { transform:translate(var(--segment-x),var(--segment-y)) scale(var(--segment-width),var(--segment-height)); } to { transform:none; } }
.t-input-control .segments input { position:absolute; width:100%; height:100%; inset:0; opacity:0; }
/* A one-pixel gap separates the thumb from the rail without darkening
   the thumb to three times the contrast of the rail against the page. */
.t-input-control input[type=range] { --range-thumb:var(--accent,#3192fc); --range-gap:0 0 0 1px var(--background,Canvas); appearance:none; border:0; width:min(100%,20rem); min-height:2.5em; background:linear-gradient(var(--control-line),var(--control-line)) center / 100% .25rem no-repeat; }
.t-input-control input[type=range]::-webkit-slider-thumb { border-radius:50%; box-shadow:var(--range-gap); }
.t-input-control input[type=range]:not([data-scheme=dark])::-webkit-slider-thumb { appearance:none; width:1rem; height:1rem; background:var(--range-thumb); }
.t-input-control input[type=range]::-moz-range-thumb { border-color:light-dark(#8a8a8a,#999); box-shadow:var(--range-gap); }
@media (forced-colors:active) { .t-input-control input[type=range] { forced-color-adjust:none; --control-line:CanvasText; --range-thumb:Highlight; --range-gap:0 0 0 1px Canvas; } .t-input-control input[type=range]::-moz-range-thumb { background:Highlight; border-color:Highlight; } }
.t-input-control input[type=color] { width:3.5em; height:2.5em; padding:.25em; }
.t-input-control .switch-target { display:inline-flex; align-items:center; min-height:2.75rem; min-width:2.75rem; cursor:pointer; }
/* The switch line also touches its tinted interior. Keep the blue fallback
   between the page and the white thumb when Highlight is translucent. */
.t-input-control .switch { --control-line:light-dark(color-mix(in srgb,CanvasText 46%,Canvas),color-mix(in srgb,CanvasText 39%,Canvas)); --switch-accent:light-dark(#3592f7,#466992); appearance:none; width:3rem; height:1.6875rem; border-radius:1rem; border:1px solid var(--control-line); background:var(--control-bg); display:grid; align-items:center; padding:0 .1875rem; }
.t-input-control .switch::after { content:''; border-radius:50%; width:1.1875rem; height:1.1875rem; background:CanvasText; }
.t-input-control .switch:checked { background-color:var(--accent,var(--switch-accent)); border-color:var(--accent,var(--switch-accent)); }
.t-input-control .switch:focus-visible { outline-color:var(--accent,var(--switch-accent)); }
.t-input-control .switch:checked::after { justify-self:end; background:var(--onAccent,white); }
.t-input-control .stepper { display:inline-flex; align-items:center; border:1px solid var(--control-line); border-radius:.55em; }
.t-input-control .stepper button { border:0; min-width:2.5em; }
.t-input-control .stepper [role=status] { min-width:2ch; padding:0 .3em; text-align:center; font-variant-numeric:tabular-nums; }
.t-input-control .calendar { display:grid; grid-template-columns:minmax(0,1fr); width:min(100%,23em); min-width:0; container-type:inline-size; gap:.3em; }
.t-input-control .month { display:flex; align-items:center; justify-content:space-between; }
.t-input-control .days { display:grid; grid-template-columns:repeat(7,minmax(max-content,1fr)); overflow-x:auto; overscroll-behavior-inline:contain; text-align:center; font-variant-numeric:tabular-nums; column-gap:.25em; row-gap:2px; }
.t-input-control .weekday-narrow { display:none; }
@container (max-width:20em) { .t-input-control .weekday-short { display:none; } .t-input-control .weekday-narrow { display:inline; } }
.t-input-control .days button { min-height:2.3em; padding:.2em; border-color:transparent; background:transparent; }
.t-input-control .days button[aria-pressed=true] { color:var(--onAccent,HighlightText); background-color:var(--accent,Highlight); }
@media (forced-colors:active) { .t-input-control .days button[aria-pressed=true] { color:HighlightText; background-color:Highlight; forced-color-adjust:none; } .t-input-control .switch::after { background:ButtonText; } .t-input-control .switch:checked { forced-color-adjust:none; background-color:Highlight; border-color:Highlight; } .t-input-control .switch:checked::after { background:HighlightText; } .t-input-control .switch:focus-visible { outline-color:Highlight; } .t-input-control .segments label:has(:checked) { outline:2px solid Highlight; } }
`

type FrameProps = Pick<SystemPickerProps, 'style' | 'direction' | 'typographyRole'> & {
  children: ReactNode
}

function Frame({ style, direction, children, typographyRole }: FrameProps) {
  const typography = useControlTypography(typographyRole)
  const scheme = useThemeScheme()
  const dir = useDirection(direction)
  return (
    <View style={style}>
      {getStyleTags([['', '', 'system-inputs', undefined, [styles]]])}
      <html.div
        className="t-input-control"
        style={{ ...typography.style, colorScheme: scheme }}
        dir={dir}
      >
        {children}
      </html.div>
    </View>
  )
}

function fieldValue(event: { currentTarget: EventTarget }) {
  return (event.currentTarget as HTMLInputElement | HTMLSelectElement).value
}

function common(props: { label: string; disabled?: boolean; testID?: string }) {
  return {
    'aria-label': props.label,
    disabled: props.disabled,
    'data-testid': props.testID,
  }
}

function RadioOptions({
  control,
  inline = false,
}: {
  control: SystemSegmentedControlProps
  inline?: boolean
}) {
  const props = control
  const name = useId()
  return (
    <Frame {...props}>
      <html.div
        className={
          inline ? 'inline-options' : props.fullWidth ? 'segments full-width' : 'segments'
        }
        role="radiogroup"
        aria-label={props.label}
        data-testid={props.testID}
      >
        {props.options.map((option) => (
          <html.label key={option.value}>
            <html.input
              type="radio"
              name={name}
              value={option.value}
              checked={props.value === option.value}
              aria-checked={props.value === option.value}
              disabled={props.disabled}
              data-testid={option.testID}
              onChange={(event) => {
                const label = event.currentTarget.parentElement
                const previous = label?.parentElement?.querySelector<HTMLInputElement>(
                  'input[aria-checked="true"]'
                )?.parentElement
                if (!inline && label && previous && previous !== label) {
                  const start = previous.getBoundingClientRect()
                  const end = label.getBoundingClientRect()
                  if (end.width && end.height) {
                    label.style.setProperty('--segment-x', start.left - end.left + 'px')
                    label.style.setProperty('--segment-y', start.top - end.top + 'px')
                    label.style.setProperty(
                      '--segment-width',
                      String(start.width / end.width)
                    )
                    label.style.setProperty(
                      '--segment-height',
                      String(start.height / end.height)
                    )
                    label.dataset.fromSegment = ''
                  }
                }
                props.onValueChange(option.value)
              }}
            />
            {option.label}
          </html.label>
        ))}
      </html.div>
    </Frame>
  )
}

export function SystemSegmentedControl(props: SystemSegmentedControlProps) {
  return <RadioOptions control={props} />
}

export function SystemPicker(props: SystemPickerProps) {
  if (props.presentation === 'inline') return <RadioOptions control={props} inline />
  const list = props.presentation === 'wheel'
  return (
    <Frame {...props}>
      <html.select
        {...common(props)}
        className="field"
        value={props.value}
        {...{
          size: list ? Math.max(2, Math.min(props.options.length, 3)) : undefined,
        }}
        onChange={(e) => props.onValueChange(fieldValue(e))}
      >
        {props.options.map((option) => (
          <html.option
            key={option.value}
            value={option.value}
            data-testid={option.testID}
          >
            {option.label}
          </html.option>
        ))}
      </html.select>
    </Frame>
  )
}

function formatField(value: Date, mode: 'date' | 'time' | 'datetime') {
  const pad = (n: number) => String(n).padStart(2, '0')
  const date =
    String(value.getFullYear()).padStart(4, '0') +
    '-' +
    pad(value.getMonth() + 1) +
    '-' +
    pad(value.getDate())
  const time = pad(value.getHours()) + ':' + pad(value.getMinutes())
  return mode === 'time' ? time : mode === 'date' ? date : date + 'T' + time
}

function parseField(text: string, current: Date, mode: 'date' | 'time' | 'datetime') {
  const result = new Date(current)
  if (mode !== 'time') {
    const [year, month, day] = text.split('T')[0].split('-').map(Number)
    result.setFullYear(year, month - 1, day)
  }
  if (mode !== 'date') {
    const [hour, minute] = text.slice(-5).split(':').map(Number)
    result.setHours(hour, minute, 0, 0)
  }
  return result
}

function monthStart(value: Date, offset = 0) {
  const month = new Date(value)
  month.setDate(1)
  month.setMonth(month.getMonth() + offset)
  return month
}

function weekStart(locale?: string) {
  const language = new Intl.Locale(
    locale ?? new Intl.DateTimeFormat().resolvedOptions().locale
  ) as Intl.Locale & {
    getWeekInfo?: () => { firstDay: number }
    weekInfo?: { firstDay: number }
  }
  return (language.getWeekInfo?.()?.firstDay ?? language.weekInfo?.firstDay ?? 7) % 7
}

function Calendar(props: SystemDatePickerProps) {
  const { value, minimumDate, maximumDate } = props
  const locale =
    typeof document === 'undefined'
      ? undefined
      : document.documentElement.lang || undefined
  const [month, setMonth] = useState(() => monthStart(value))
  const startOfWeek = weekStart(locale)
  const [focusDay, setFocusDay] = useState(value.getDate())
  const direction = useDirection(props.direction)
  const label = (date: Date, options: Intl.DateTimeFormatOptions) =>
    date.toLocaleDateString(locale, options)
  const previous = monthStart(month, -1)
  const next = monthStart(month, 1)
  const last = new Date(next)
  last.setDate(0)
  const dayKey = (date: Date) => formatField(date, 'date')
  const min = minimumDate && dayKey(minimumDate),
    max = maximumDate && dayKey(maximumDate)
  const firstAvailable = min && min > dayKey(month) ? minimumDate!.getDate() : 1
  const lastAvailable =
    max && max < dayKey(last) ? maximumDate!.getDate() : last.getDate()
  const activeDay = Math.max(firstAvailable, Math.min(lastAvailable, focusDay))
  function navigateDay(event: KeyboardEvent<HTMLElement>, day: Date) {
    const horizontal = direction === 'rtl' ? -1 : 1
    const delta = {
      ArrowRight: horizontal,
      ArrowLeft: -horizontal,
      ArrowDown: 7,
      ArrowUp: -7,
      Home: -((day.getDay() - startOfWeek + 7) % 7),
      End: 6 - ((day.getDay() - startOfWeek + 7) % 7),
    }[event.key]
    if (delta == null) return
    event.preventDefault()
    const days = event.currentTarget.closest('.days')
    const target = new Date(day)
    target.setDate(day.getDate() + delta)
    const key = dayKey(target)
    if ((min && key < min) || (max && key > max)) return
    if (
      target.getMonth() !== month.getMonth() ||
      target.getFullYear() !== month.getFullYear()
    )
      setMonth(monthStart(target))
    setFocusDay(target.getDate())
    requestAnimationFrame(() =>
      days?.querySelector<HTMLButtonElement>('[data-day="' + key + '"]')?.focus()
    )
  }
  return (
    <html.div
      className="calendar"
      role="group"
      aria-label={props.label}
      data-testid={props.testID}
    >
      <html.div className="month">
        {[previous, month, next].map((date, i) =>
          i === 1 ? (
            <html.strong key={i} aria-live="polite">
              {label(date, { month: 'long', year: 'numeric' })}
            </html.strong>
          ) : (
            <html.button
              type="button"
              key={i}
              aria-label={label(date, { month: 'long', year: 'numeric' })}
              disabled={
                props.disabled ||
                (i === 0 ? !!min && dayKey(month) <= min : !!max && dayKey(next) > max)
              }
              onClick={() => setMonth(date)}
            >
              <ControlSymbol
                name={(i === 0) === (direction === 'ltr') ? 'left' : 'right'}
              />
            </html.button>
          )
        )}
      </html.div>
      <html.div className="days">
        {Array.from({ length: 7 }, (_, i) => {
          const weekday = new Date(2024, 0, 7 + startOfWeek + i)
          return (
            <html.span key={i} aria-hidden>
              <html.span className="weekday-short">
                {label(weekday, { weekday: 'short' })}
              </html.span>
              <html.span className="weekday-narrow">
                {label(weekday, { weekday: 'narrow' })}
              </html.span>
            </html.span>
          )
        })}
        {Array.from({ length: last.getDate() }, (_, i) => {
          const day = new Date(value)
          day.setFullYear(month.getFullYear(), month.getMonth(), i + 1)
          const key = dayKey(day)
          return (
            <html.button
              type="button"
              key={key}
              data-day={key}
              tabIndex={i + 1 === activeDay ? 0 : -1}
              onKeyDown={(e) => navigateDay(e, day)}
              onFocus={() => setFocusDay(i + 1)}
              aria-label={label(day, { dateStyle: 'full' })}
              aria-pressed={key === dayKey(value)}
              disabled={props.disabled || (!!min && key < min) || (!!max && key > max)}
              style={
                i === 0
                  ? { gridColumnStart: ((month.getDay() - startOfWeek + 7) % 7) + 1 }
                  : undefined
              }
              onClick={() => props.onValueChange(day)}
            >
              {day.toLocaleString(locale, { day: 'numeric' })}
            </html.button>
          )
        })}
      </html.div>
    </html.div>
  )
}

export function SystemDatePicker(props: SystemDatePickerProps) {
  const { mode = 'date', value, minimumDate, maximumDate, onValueChange } = props
  const inline = props.presentation === 'inline' && mode !== 'time'
  const fieldMode = inline ? 'time' : mode
  function change(date: Date) {
    if (Number.isFinite(+date))
      onValueChange(
        new Date(
          Math.max(
            minimumDate?.getTime() ?? -Infinity,
            Math.min(maximumDate?.getTime() ?? Infinity, +date)
          )
        )
      )
  }
  const bound = (date?: Date) =>
    date &&
    (fieldMode !== 'time' || formatField(date, 'date') === formatField(value, 'date'))
      ? formatField(date, fieldMode)
      : undefined
  return (
    <Frame {...props}>
      {inline && (
        <Calendar
          key={value.getFullYear() + '-' + value.getMonth()}
          {...props}
          onValueChange={change}
        />
      )}
      {(!inline || mode === 'datetime') && (
        <html.input
          {...common(props)}
          data-testid={inline && props.testID ? props.testID + '-time' : props.testID}
          className="field"
          type={fieldMode === 'datetime' ? 'datetime-local' : fieldMode}
          value={formatField(value, fieldMode)}
          min={bound(minimumDate)}
          max={bound(maximumDate)}
          onChange={(e) => {
            if (fieldValue(e)) change(parseField(fieldValue(e), value, fieldMode))
          }}
        />
      )}
    </Frame>
  )
}

export function SystemSlider(props: SystemSliderProps) {
  const scheme = useThemeScheme()
  const { min, max, step, value } = inputRange(
    props.value,
    props.min,
    props.max,
    props.step
  )
  return (
    <Frame {...props}>
      <html.input
        {...common(props)}
        type="range"
        data-scheme={scheme}
        min={min}
        max={max}
        step={step ?? 'any'}
        value={String(value)}
        onChange={(e) => props.onValueChange(Number(fieldValue(e)))}
      />
    </Frame>
  )
}

export function SystemStepper(props: SystemStepperProps) {
  const messages = useMessages()
  const range = inputRange(props.value, props.min, props.max, props.step ?? 1)
  function button(sign: number) {
    const next = inputRange(
      range.value + sign * (range.step ?? 1),
      range.min,
      range.max,
      range.step
    ).value
    return (
      <html.button
        type="button"
        disabled={props.disabled || range.value === next}
        aria-label={formatControlMessage(
          messages[sign > 0 ? 'stepper.increase' : 'stepper.decrease'],
          { label: props.label }
        )}
        onClick={() => props.onValueChange(next)}
      >
        <ControlSymbol name={sign > 0 ? 'plus' : 'minus'} />
      </html.button>
    )
  }
  return (
    <Frame {...props}>
      <html.div
        className="stepper"
        role="group"
        aria-label={props.label}
        data-testid={props.testID}
      >
        {button(-1)}
        {props.showValue !== false && <html.span role="status">{range.value}</html.span>}
        {button(1)}
      </html.div>
    </Frame>
  )
}

export function SystemToggle(props: SystemToggleProps) {
  return (
    <Frame {...props}>
      <html.label className="switch-target">
        <html.input
          {...common(props)}
          type="checkbox"
          role="switch"
          aria-checked={props.value}
          className="switch"
          checked={props.value}
          onChange={() => props.onValueChange(!props.value)}
        />
      </html.label>
    </Frame>
  )
}

export function SystemColorWell(props: SystemColorWellProps) {
  return (
    <Frame {...props}>
      <html.input
        {...common(props)}
        type="color"
        className="field"
        value={props.value}
        onChange={(e) => props.onValueChange(fieldValue(e))}
      />
    </Frame>
  )
}
