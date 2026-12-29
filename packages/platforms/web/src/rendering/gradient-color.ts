import { getBrowserWindow } from '../environment/browserMedia'
export function supportsGradientColor(color: string) {
  // CSS-wide keywords like inherit are legal on color itself but cannot be
  // used as stops. Ask the browser to validate both contexts.
  if (typeof CSS !== 'undefined' && CSS.supports) {
    return (
      CSS.supports('color', color) &&
      CSS.supports('background-image', `linear-gradient(${color}, transparent)`)
    )
  }
  const value = color.trim().toLowerCase()
  if (/^(?:inherit|initial|unset|revert|revert-layer)$/.test(value)) return false
  const page = getBrowserWindow()?.document
  if (page) {
    const style = page.createElement('span').style
    style.color = value
    return !!style.color
  }
}
