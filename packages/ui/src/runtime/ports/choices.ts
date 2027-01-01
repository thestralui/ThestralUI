import type { ChoiceHostProps } from '@thestralui/contracts/input/choice-host'
import type { ComponentType } from 'react'

export let getChoiceHost: () => ComponentType<ChoiceHostProps> | undefined

export function bindChoices(resolve: typeof getChoiceHost) {
  getChoiceHost = resolve
}
