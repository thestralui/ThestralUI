import { optionalNativeView } from './optionalNativeView'

export const MaterialInput = optionalNativeView(
  (globalThis as any).expo?.modules?.ThestralMaterial?.inputsAvailable,
  'ThestralMaterial',
  'MaterialInputView'
)
