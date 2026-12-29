import { createStyledContext } from '../../../styling/createStyledContext'

export const context = createStyledContext<{ color?: string; active: boolean }>(
  {
    color: undefined,
    active: false,
  },
  'Toggle'
)

export const useToggleGroupItem = () => {
  return context.useStyledContext()
}
