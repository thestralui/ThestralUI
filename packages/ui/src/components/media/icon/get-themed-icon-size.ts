import { getFontSize } from '../../../styling/typography/font-size'

/** icon px for a size: numbers are px, strings are font size keys, else the 16px default */
export const getThemedIconSize = (
  size: string | number | boolean | null | undefined,
  scaleIcon = 1
) => {
  if (typeof size === 'number') return size * scaleIcon
  if (typeof size === 'string') return getFontSize(size as any) * scaleIcon
  return 16 * scaleIcon
}
