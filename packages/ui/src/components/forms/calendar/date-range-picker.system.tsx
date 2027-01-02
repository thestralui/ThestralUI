import { fieldValue } from '../../../runtime/ports/input-controls'
import { dayKey, parseDay, type CalendarBounds } from '../date-picker/civil-day.model'
import { controlElements as html, Frame } from '../input/input-controls'
import type { RangeDraft } from './date-range-picker.model'
export type RangeEditorProps = CalendarBounds & {
  draft: RangeDraft
  setDraft: (value: RangeDraft) => void
  label: string
  startLabel: string
  endLabel: string
  locale?: string
  direction?: 'ltr' | 'rtl'
  testID?: string
  readOnly?: boolean
}
export function RangeEditor({
  draft,
  setDraft,
  testID,
  minimumDate,
  maximumDate,
  startLabel,
  endLabel,
  direction,
  locale,
  readOnly,
}: RangeEditorProps) {
  function input(
    key: 'start' | 'end',
    label: string,
    min?: Date | null,
    max?: Date | null
  ) {
    const value = draft[key]
    return (
      <html.label
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(10em, 100%), 1fr))',
          alignItems: 'center',
          width: '100%',
          minWidth: 0,
          gap: '.5em',
        }}
      >
        {label}
        <html.input
          type="date"
          lang={locale}
          className="field"
          style={{ width: '100%' }}
          readOnly={readOnly}
          data-testid={testID && testID + '-' + key}
          value={value ? dayKey(value) : ''}
          min={min ? dayKey(min) : undefined}
          max={max ? dayKey(max) : undefined}
          onChange={(event) => {
            if (!readOnly) setDraft({ ...draft, [key]: parseDay(fieldValue(event)) })
          }}
        />
      </html.label>
    )
  }
  return (
    <Frame direction={direction}>
      {input('start', startLabel, minimumDate, draft.end ?? maximumDate)}
      {input('end', endLabel, draft.start ?? minimumDate, maximumDate)}
    </Frame>
  )
}
