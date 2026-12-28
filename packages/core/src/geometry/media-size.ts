// Android measures a fixed media dimension in integer pixels before placing it.
// Yoga normally rounds the leading and trailing edges separately. In a centered
// frame that can change the image scale or gradient coordinates by a whole row.
// Split the measured extent as Android Gravity.CENTER does (spare pixel last).
export function mediaSize(value: number, density: number) {
  const pixels = Math.round(value * density)
  if (!pixels || pixels === value * density) return
  return {
    size: pixels / density,
    origin: (Math.floor(-pixels / 2) + pixels / 2) / density,
  }
}
