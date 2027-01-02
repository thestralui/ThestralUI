import type {
  CalendarViewProps,
  RangeDialog,
} from '@thestralui/contracts/system-ui/calendar'
import { missingRegistration, snapshotControls } from '@thestralui/expo-modules/registry'
import { bindCalendar } from '@thestralui/ui/runtime/ports/calendar'
import { optionalNativeView } from '@thestralui/ui/runtime/ports/optional-view'
import { controlRuntime, nativeControlFailure } from '../constants/controlCapabilities'

const name = 'ThestralCalendar'
const view = 'ThestralCalendarView'
function lookup(dialog: boolean) {
  const { capabilities, registry, viewExists } = controlRuntime()
  const { modules } = snapshotControls(
    [name],
    capabilities.platform,
    capabilities.version,
    registry
  )
  const missing = dialog
    ? (missingRegistration(modules, { module: name, method: 'openRange' }) ??
      missingRegistration(modules, { module: name, method: 'dismissRange' }))
    : missingRegistration(modules, { module: name, view }, viewExists)
  if (missing) {
    nativeControlFailure(
      dialog ? 'DateRangePicker' : 'Calendar',
      'Missing native module ' + missing + '. Rebuild the app with the native controls.'
    )
    return
  }
  return modules[name] as RangeDialog
}
let host: React.ComponentType<CalendarViewProps> | undefined
export function setupCalendar() {
  bindCalendar({
    view() {
      if (!lookup(false)) return
      host ??= optionalNativeView<CalendarViewProps>(true, name, view)
      if (!host)
        nativeControlFailure(
          'Calendar',
          'Missing native module ' + name + '.' + view + '. Rebuild the app.'
        )
      return host
    },
    dialog: () => lookup(true),
  })
}
