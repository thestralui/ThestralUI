import '../../setup/integrations/snap'
export { SameStyleDatePicker as DatePicker } from '@thestralui/ui/components/forms/date-picker/date-picker.drawn'
import type { DatePickerProps as Props } from '@thestralui/ui/components/forms/date-picker/date-picker.types'
export type DatePickerProps = Omit<Props, 'native'>
export type { WeekStart } from '@thestralui/ui/components/forms/date-picker/date-picker.types'
