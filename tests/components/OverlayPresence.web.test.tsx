import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { createAnimations } from 'thestralui/animations/css'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { Tooltip, TooltipGroup } from '@thestralui/ui/components/overlays/tooltip/index'
import { afterEach, expect, test, vi } from 'vitest'

const animations = createAnimations({ fade: 'opacity 200ms linear' })
const config = createThestralUI({ ...getDefaultThestralUIConfig(), animations })
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

test('dialog close notification waits until the overlay and content both exit', async () => {
  vi.useFakeTimers()
  const notify = vi.fn()
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config}>
      <Dialog open={open} onAnimationComplete={notify}>
        <Dialog.Portal>
          <Dialog.Overlay data-testid="backdrop" transition="fade" opacity="1 exit:0" />
          <Dialog.Content aria-label="Details" transition="none" />
        </Dialog.Portal>
      </Dialog>
    </ThestralUIProvider>
  )
  const page = render(scene(true))
  const overlay = Promise.withResolvers<void>()
  page.getByTestId('backdrop').getAnimations = () =>
    [
      { transitionProperty: 'opacity', finished: overlay.promise },
    ] as unknown as Animation[]
  page.rerender(scene(false))
  await act(async () => vi.advanceTimersByTime(48))
  expect(notify).not.toHaveBeenCalledWith({ open: false })
  await act(async () => overlay.resolve())
  expect(notify.mock.calls.filter(([event]) => !event.open)).toHaveLength(1)
})

test('drawn menu retains the authored content class while transitioning', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Menu open>
        <Menu.Trigger>Open</Menu.Trigger>
        <Menu.Content transition="fade" className="local-menu" data-testid="menu" />
      </Menu>
    </ThestralUIProvider>
  )
  expect(page.getByTestId('menu').classList.contains('local-menu')).toBe(true)
})

test.each([true, false])(
  'group suppression %s keeps the first enter and controls subsequent transitions',
  async (preventAnimation) => {
    vi.useFakeTimers()
    const calls = vi.spyOn(animations, 'useAnimations')
    const page = render(
      <ThestralUIProvider config={config}>
        <TooltipGroup delay={0} preventAnimation={preventAnimation}>
          {['First', 'Second'].map((label) => (
            <Tooltip key={label} restMs={0}>
              <Tooltip.Trigger asChild>
                <button type="button">{label}</button>
              </Tooltip.Trigger>
              <Tooltip.Content transition="fade" data-testid={label}>
                {label} hint
              </Tooltip.Content>
            </Tooltip>
          ))}
        </TooltipGroup>
      </ThestralUIProvider>
    )
    const hover = async (label: string) => {
      const button = page.getByRole('button', { name: label })
      fireEvent.mouseEnter(button)
      fireEvent.mouseMove(button)
      await act(async () => vi.advanceTimersByTime(30))
      const props = calls.mock.calls
        .map(([args]) => args.props)
        .filter((props) => props['data-testid'] === label)
      expect(props.length).toBeGreaterThan(0)
      return props.at(-1)!.transition
    }
    expect(await hover('First')).toEqual(
      preventAnimation ? { enter: 'fade', exit: 'none' } : 'fade'
    )
    expect(await hover('Second')).toBe(preventAnimation ? null : 'fade')
  }
)
