export const supportsRatio = () =>
  typeof CSS !== 'undefined' && CSS.supports?.('aspect-ratio', '1') === true
