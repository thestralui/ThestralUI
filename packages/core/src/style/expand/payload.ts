// Strings already carry their authored units. Finite numbers use the same
// property table as direct atomic styles on both web and native.
export const plainValueToPayload = (
  value: unknown,
  property: string,
  stylePropsUnitless: Readonly<Record<string, boolean>>
): string | null => {
  if (typeof value === 'string') return value
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  if (
    property === 'rotate' ||
    property === 'rotateX' ||
    property === 'rotateY' ||
    property === 'rotateZ'
  ) {
    return value === 0 ? '0' : `${value}deg`
  }
  if (
    property === 'x' ||
    property === 'y' ||
    property === 'perspective' ||
    property === 'translateX' ||
    property === 'translateY'
  ) {
    return value === 0 ? '0' : `${value}px`
  }
  return stylePropsUnitless[property] ? String(value) : `${value}px`
}
