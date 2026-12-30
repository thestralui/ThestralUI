process.env.THESTRALUI_TARGET = 'native'

import { getGestures } from '@thestralui/ui/runtime/runtime'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
// ThestralUIProvider must come from the same built module as View/createThestralUI —
// importing it from ../core/src/index loads a second copy of the package whose
// setupHooks overwrites the built one's hooks with closures over a broken
// (web-resolved, null) baseViews. gesture freeze state belongs to the runtime so the
// built provider works with the source gestureState import below.
import { ThestralUIProvider, View, createThestralUI } from 'thestralui/styling'
import { render } from '@testing-library/react-native'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { getGestureHandler } from '../../packages/thestralui/src/setup/native/gestureState'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

function resetGestureHandlerFreeze() {
  delete getGestures().freeze
}

function setGestureHandlerEnabled(enabled: boolean) {
  getGestureHandler().set({
    enabled,
    Gesture: null,
    GestureDetector: null,
    ScrollView: null,
  })
}

beforeEach(() => {
  resetGestureHandlerFreeze()
  setGestureHandlerEnabled(false)
})

afterEach(() => {
  vi.restoreAllMocks()
  resetGestureHandlerFreeze()
  setGestureHandlerEnabled(false)
})

describe('gesture handler enabled freeze', () => {
  test('ignores late disable after ThestralUIProvider mounts', () => {
    setGestureHandlerEnabled(true)

    render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <View />
      </ThestralUIProvider>
    )

    expect(getGestures().freeze).toMatchObject({
      frozen: true,
      enabled: true,
    })

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    getGestureHandler().disable()

    expect(getGestureHandler().isEnabled).toBe(true)
    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(warnSpy.mock.calls[0]?.[0]).toContain(
      'Configure gesture handler mode before the first render.'
    )
  })
})
