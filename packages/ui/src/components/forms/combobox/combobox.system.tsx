import type { ChoiceEvent, ChoiceSnapshot } from '@thestralui/contracts/input/choice-host'
import type { Ref } from 'react'

export type AndroidChoicesProps = Omit<
  ChoiceSnapshot,
  'revision' | 'dark' | 'textEventCount'
> & {
  controlRef?: Ref<{ focus(): void }>
  onBackspace?: () => void
  onEvent: (event: ChoiceEvent) => void
}

export function AndroidChoices(_props: AndroidChoicesProps): never {
  throw new Error('The Material search popup is only available on Android')
}
