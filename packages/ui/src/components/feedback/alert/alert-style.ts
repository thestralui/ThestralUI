import type { AlertSize, AlertVariant } from './alert.parts'

const fontSize = { sm: '3', md: '5', lg: '7' } as const

export function useAlertStyle(size: AlertSize, _variant: AlertVariant) {
  return {
    frame: {},
    title: { fontWeight: '700', fontSize: fontSize[size] },
    description: { fontSize: fontSize[size] },
    content: { gap: '1' },
    message: {},
    dismiss: {},
    closeColor: 'color',
    closeSize: 16,
  } as const
}
