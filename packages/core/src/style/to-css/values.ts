export function webStyleValue(
  value: any,
  property: string,
  stylePropsUnitless: object
): any {
  if (
    property === 'lineHeight' ||
    property.startsWith('--') ||
    property in stylePropsUnitless
  )
    return value
  if (typeof value?.__getValue === 'function') value = value.__getValue()
  return typeof value === 'number' ? `${value}px` : value
}

function shadowUnit(value: any) {
  return typeof value === 'number' ? value + 'px' : value || '0px'
}
export function webShadow(
  offset: { width?: number; height?: number } | undefined,
  radius: any,
  color: string
) {
  return `${shadowUnit(offset?.width)} ${shadowUnit(offset?.height)} ${shadowUnit(radius)} ${color}`
}

export function webFlex(value: number, compat: string | undefined) {
  return value === -1
    ? '0 auto'
    : compat === 'legacy'
      ? `${value} auto`
      : compat && compat !== 'web'
        ? value > 0
          ? `${value} 0 0`
          : `0 ${-value} auto`
        : value < 0
          ? value
          : `${value} 0px`
}

export function webTransform(
  property: string,
  value: unknown,
  emit: (property: string, value: unknown) => void,
  compose: (name: 'translate' | 'scale') => void
) {
  const targets =
    property === 'scale'
      ? ['--t-scale-x', '--t-scale-y']
      : [
          property === 'x'
            ? '--t-x'
            : property === 'y'
              ? '--t-y'
              : property === 'scaleX'
                ? '--t-scale-x'
                : property === 'scaleY'
                  ? '--t-scale-y'
                  : 'rotate',
        ]
  for (const target of targets) {
    let targetValue = value
    if (typeof targetValue === 'number') {
      if (target === '--t-x' || target === '--t-y') targetValue = `${targetValue}px`
      else if (target === 'rotate') targetValue = `${targetValue}deg`
    }
    emit(target, targetValue)
    if (target === '--t-x' || target === '--t-y') compose('translate')
    else if (target.startsWith('--t-scale')) compose('scale')
  }
}
