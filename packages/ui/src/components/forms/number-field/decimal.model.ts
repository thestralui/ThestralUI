import { numberFormat } from '../../../runtime/numberFormat.model'

export type Decimal = string
type Options = {
  locale?: string
  min?: Decimal
  max?: Decimal
  useGrouping?: boolean
  fractionDigits?: number
  currency?: string
  currencyDisplay?: 'symbol' | 'code'
}
type Digits = { digits: string[]; decode: (char: string) => string | undefined }
type Draft =
  | { error: null; value: Decimal | null }
  | { error: 'invalid' | 'incomplete' | 'range' | 'precision' }

export function normalizeDecimal(value: Decimal): Decimal | undefined {
  const match = /^(-?)([0-9]{1,30})(\.[0-9]{1,12})?$/.exec(value)
  if (!match) return
  const magnitude = match[2].replace(/^0+(?=\d)/, '') + (match[3] ?? '')
  return /[1-9]/.test(magnitude) ? match[1] + magnitude : magnitude
}

/** Compare canonical values without losing a minor unit beyond Number's precision. */
export function compareDecimal(a: Decimal, b: Decimal) {
  const negative = a.startsWith('-')
  if (negative !== b.startsWith('-')) return negative ? -1 : 1
  function magnitude(value: string) {
    const [whole, fraction = ''] = value.slice(negative ? 1 : 0).split('.')
    return whole.padStart(30, '0') + fraction.padEnd(12, '0')
  }
  const left = magnitude(a)
  const right = magnitude(b)
  return left === right ? 0 : (left < right ? -1 : 1) * (negative ? -1 : 1)
}

function supported(code: string) {
  if (!/^[A-Z]{3}$/.test(code)) return false
  try {
    return (
      typeof Intl === 'undefined' ||
      !Intl.supportedValuesOf ||
      Intl.supportedValuesOf('currency').includes(code)
    )
  } catch {
    // Some engines only implement the older Intl.NumberFormat APIs.
    return true
  }
}

function stripMarks(text: string) {
  return text.replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim()
}

// Some phone engines localize numbers but omit formatToParts. The probes below
// have a known integer width, so separators before that boundary are groups.
function sampleParts(value: number, formatted: string, digits: Digits) {
  const chars = Array.from(formatted)
  let end = chars.length
  while (end && !digits.decode(chars[end - 1])) end--
  const width = String(Math.abs(Math.trunc(value))).length
  const result: Intl.NumberFormatPart[] = []
  let seen = 0
  for (const [index, char] of chars.entries()) {
    let type: Intl.NumberFormatPart['type']
    if (digits.decode(char)) type = ++seen <= width ? 'integer' : 'fraction'
    else if (seen && index < end) type = seen < width ? 'group' : 'decimal'
    else if (/[-\u2212]/.test(char)) type = 'minusSign'
    else type = stripMarks(char) ? 'currency' : 'literal'
    const previous = result.at(-1)
    if (previous?.type === type) previous.value += char
    else result.push({ type, value: char })
  }
  return result
}

export function decimalModel(options: Options, digits: Digits) {
  const { locale, useGrouping = true, currencyDisplay = 'symbol' } = options
  const code = options.currency?.toUpperCase()
  const currency = code && supported(code) ? code : undefined
  const formatOptions: Intl.NumberFormatOptions = currency
    ? { style: 'currency', currency, currencyDisplay }
    : {}
  const formatter = numberFormat(formatOptions, locale)
  const minorDigits =
    'resolvedOptions' in formatter
      ? formatter.resolvedOptions?.().maximumFractionDigits
      : undefined
  const fractionDigits = options.fractionDigits ?? (currency ? (minorDigits ?? 0) : 3)
  const min = options.min === undefined ? undefined : normalizeDecimal(options.min)
  const max = options.max === undefined ? undefined : normalizeDecimal(options.max)
  const valid =
    (code === undefined || !!currency) &&
    (!currency ||
      options.fractionDigits !== undefined ||
      typeof minorDigits === 'number') &&
    Number.isInteger(fractionDigits) &&
    fractionDigits >= 0 &&
    fractionDigits <= 12 &&
    (options.min === undefined || !!min) &&
    (options.max === undefined || !!max) &&
    (!min || !max || compareDecimal(min, max) <= 0)

  // Only these small samples reach Intl, including on engines that coerce strings
  // to doubles. Keep all digits of the user's whole and fractional parts intact.
  const parts = (value: number, source = formatter) => {
    if ('formatToParts' in source && source.formatToParts)
      return source.formatToParts(value)
    return 'resolvedOptions' in source
      ? sampleParts(value, source.format(value), digits)
      : []
  }
  const sample = parts(-123456789.1)
  const pick = (name: string, source = sample) =>
    source.find((p) => p.type === name)?.value
  const minus = pick('minusSign') ?? '-'
  const decimal =
    pick('decimal') ?? pick('decimal', parts(1.1, numberFormat({}, locale))) ?? '.'
  const group = pick('group')
  const chunks = sample
    .filter((p) => p.type === 'integer')
    .map((p) => Array.from(p.value).length)
  const primary = chunks.at(-1) ?? 3
  const secondary = chunks.at(-2) ?? primary
  const threshold = pick('group', parts(1234)) ? 4 : 5
  const marker =
    currency &&
    (currencyDisplay === 'symbol'
      ? pick('currency')
      : pick('currency', parts(1, numberFormat({ style: 'currency', currency }, locale))))
  const markers = [currency, marker && stripMarks(marker)]

  function affixes(template: Intl.NumberFormatPart[], negative: boolean) {
    if (!template.length) {
      return {
        prefix: (negative ? '-' : '') + (currency ? currency + '\u00a0' : ''),
        suffix: '',
      }
    }
    const first = template.findIndex((p) => p.type === 'integer')
    let end = template.length - 1
    while (
      end > first &&
      template[end].type !== 'integer' &&
      template[end].type !== 'fraction'
    )
      end--
    return {
      prefix: template
        .slice(0, first)
        .map((p) => p.value)
        .join(''),
      suffix: template
        .slice(end + 1)
        .map((p) => p.value)
        .join(''),
    }
  }
  const positive = affixes(parts(1), false)
  const negative = affixes(sample, true)

  function grouped(whole: string) {
    if (!group || whole.length <= primary) return whole
    let result = whole.slice(-primary)
    for (let end = whole.length - primary; end > 0; end -= secondary) {
      result = whole.slice(Math.max(0, end - secondary), end) + group + result
    }
    return result
  }

  function display(value: Decimal | null, editing: boolean) {
    if (value === null) return ''
    const signed = value.startsWith('-')
    const [whole, fraction] = value.slice(signed ? 1 : 0).split('.')
    const integer =
      !editing && useGrouping && whole.length >= threshold ? grouped(whole) : whole
    const amount = integer + (fraction ? decimal + fraction : '')
    const localized = sample.length
      ? amount.replace(/\d/g, (d) => digits.digits[d.charCodeAt(0) - 48])
      : amount
    if (editing) return (signed ? minus : '') + localized
    const { prefix, suffix } = signed ? negative : positive
    return prefix + localized + suffix
  }

  const hasMinus = (text: string) => text.startsWith(minus) || text.startsWith('-')
  function parse(input: string): Draft {
    if (!valid) return { error: 'invalid' }
    let raw = stripMarks(input)
    if (!raw) return { value: null, error: null }
    let signed = hasMinus(raw)
    if (signed) raw = raw.slice(1).trimStart()
    for (const token of markers) {
      if (!token) continue
      if (raw.startsWith(token)) raw = raw.slice(token.length).trimStart()
      else if (raw.endsWith(token)) raw = raw.slice(0, -token.length).trimEnd()
      else continue
      if (!signed && hasMinus(raw)) {
        signed = true
        raw = raw.slice(1)
      }
      break
    }
    if (!raw) return { error: signed ? 'incomplete' : 'invalid' }
    let text = ''
    for (const char of raw) text += digits.decode(char) ?? char
    if (group && !group.trim()) text = text.replace(/[ \u00a0\u202f]/g, group)
    const separator = group !== '.' && !text.includes(decimal) ? '.' : decimal
    const [integer, fraction, extra] = text.split(separator)
    if (extra !== undefined || (fraction && /\D/.test(fraction)))
      return { error: 'invalid' }
    const whole = group ? integer.split(group).join('') : integer
    if (
      /\D/.test(whole) ||
      whole.length > 30 ||
      (whole !== integer && grouped(whole) !== integer)
    ) {
      return { error: 'invalid' }
    }
    if (fraction === '') return { error: 'incomplete' }
    if (fraction && fraction.length > fractionDigits) return { error: 'precision' }
    const value = normalizeDecimal(
      (signed ? '-' : '') + (whole || '0') + (fraction ? '.' + fraction : '')
    )
    if (!value) return { error: 'invalid' }
    if (
      (min && compareDecimal(value, min) < 0) ||
      (max && compareDecimal(value, max) > 0)
    ) {
      return { error: 'range' }
    }
    return { value, error: null }
  }

  return {
    valid,
    fractionDigits,
    allowNegative: valid && (!min || min.startsWith('-')),
    ...positive,
    parse,
    format: (value: Decimal | null) => display(value, false),
    editable: (value: Decimal | null) => display(value, true),
    toggleSign(text: string) {
      // A pasted amount may put the sign after the currency or a direction mark.
      const raw = stripMarks(text)
      const token = markers.find((marker) => marker && raw.startsWith(marker))
      const amount = token ? raw.slice(token.length).trimStart() : raw
      return hasMinus(amount) ? text.replace(amount[0], '') : minus + text
    },
  }
}
