import { numberFormat } from '../../../runtime/numberFormat.model'
import { pageLanguage } from '../../../runtime/ports/input-controls'

/** Decode a single code point so callers can retain offsets in the original text. */
export function localeDigits(locale = pageLanguage?.()) {
  const formatter = numberFormat({ useGrouping: false }, locale)
  const format = (value: number) => formatter.format(value)
  const digits = Array.from({ length: 10 }, (_, index) => format(index))
  const lookup = new Map<string, string>()
  for (const set of [digits, '0123456789', '٠١٢٣٤٥٦٧٨٩', '۰۱۲۳۴۵۶۷۸۹', '०१२३४५६७८९']) {
    for (let n = 0; n < 10; n++) lookup.set(set[n], String(n))
  }
  return { digits, format, decode: (char: string) => lookup.get(char) }
}
