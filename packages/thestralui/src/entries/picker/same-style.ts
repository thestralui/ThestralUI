import '../../setup/integrations/snap'
export { SameStylePicker as Picker } from '@thestralui/ui/components/forms/select/picker.drawn'
import type { PickerProps as Props } from '@thestralui/ui/components/forms/select/picker.types'
export type PickerProps = Omit<Props, 'native'>
export type { PickerOption } from '@thestralui/ui/components/forms/select/picker.types'
