/** RN resolves a named Android system font to normal or bold. The default face
 * accepts numeric weights directly, including when Fabric measures its width. */
export function needsDefaultAndroidTypeface(family: unknown, weight: unknown) {
  if (family !== 'sans-serif' && family !== 'System') return false
  const numeric = Number(weight)
  return numeric >= 100 && numeric <= 900 && numeric !== 400 && numeric !== 700
}
