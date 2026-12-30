import { createAlert } from './alert.parts'
import { useAnnouncement } from './use-announcement.native'

export type { AlertProps, AlertSize, AlertVariant } from './alert.parts'
export const Alert = createAlert(useAnnouncement)
