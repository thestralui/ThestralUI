import { createStyledContext } from '@thestralui/web'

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
