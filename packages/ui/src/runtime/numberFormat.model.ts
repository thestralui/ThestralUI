// Some embedded runtimes provide only part of Intl. Keep numeric controls
// readable there, including on platforms that announce the formatted value.
export function numberFormat(options: Intl.NumberFormatOptions, locale?: string) {
  if (typeof Intl === 'undefined' || !Intl.NumberFormat) {
    return {
      format(value: number) {
        return options.style === 'percent'
          ? Number((value * 100).toFixed(options.maximumFractionDigits ?? 0)) + '%'
          : String(value)
      },
    }
  }
  try {
    return new Intl.NumberFormat(locale, options)
  } catch (error) {
    if (!(error instanceof RangeError) || !locale) throw error
    return new Intl.NumberFormat(undefined, options)
  }
}

// Arabic-Indic digits can reverse whole operands around a neutral separator
// even in an LTR text run. Keep the separator in the logical number order.
export function numericSequence(value: string) {
  return /[\u0660-\u0669]/.test(value)
    ? value.replace(/[–+().\s/-]+/g, '\u200e$&\u200e')
    : value
}
