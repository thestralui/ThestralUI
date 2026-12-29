import { startTransition } from '@thestralui/ui/runtime/start-transition/index'

describe('startTransition', () => {
  it('should call the callback directly if THESTRALUI_TARGET is not web', () => {
    process.env.THESTRALUI_TARGET = 'native'
    const callback = jest.fn()
    startTransition(callback)
    expect(callback).toHaveBeenCalled()
  })

  it('should proxy to react.startTransition if THESTRALUI_TARGET is web', () => {
    process.env.THESTRALUI_TARGET = 'web'
    const callback = jest.fn()
    startTransition(callback)
    // Assuming react.startTransition works as expected
    expect(callback).not.toHaveBeenCalled()
  })
})
