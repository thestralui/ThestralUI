import { createCommandScope } from '../../../behaviors/commands/CommandScope'
import { isAndroid } from '../../../runtime/environment'
import { nativeControlView } from '../../../styling/ports/native-controls'

export const CommandScope = createCommandScope(
  nativeControlView('CommandScope'),
  isAndroid
)
