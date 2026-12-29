process.env.THESTRALUI_TARGET = 'native'

import { getGestures } from '@thestralui/ui/runtime/runtime'
import {
  ButtonFrame,
  ButtonText,
  useButton,
} from '@thestralui/ui/components/actions/button/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  ThestralUIProvider,
  createRefComponent,
  createThestralUI,
  styled,
} from 'thestralui/styling'
import { render } from '@testing-library/react-native'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { getGestureHandler } from '../../packages/thestralui/src/setup/native/gestureState'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

const StyledButton = styled(ButtonFrame, {
  displayName: 'StyledButtonHookRegression',
  variants: {
    disabled: {
      true: {
        opacity: 0.4,
      },
    },
  } as const,
})

const WrappedButton = createRefComponent<any, { disabled?: boolean }>(
  function WrappedButton({ disabled }, ref) {
    return (
      <StyledButton ref={ref} disabled={disabled} onPress={() => {}}>
        <ButtonText>Submit</ButtonText>
      </StyledButton>
    )
  }
)

function TestButton(props: { disabled?: boolean; testID?: string }) {
  const { props: buttonProps } = useButton({
    ...props,
    children: 'Submit',
    onPress: () => {},
  })

  return <ButtonFrame {...buttonProps} />
}

function createGestureStub() {
  const gesture: any = {}

  for (const method of [
    'runOnJS',
    'maxDuration',
    'minDuration',
    'manualActivation',
    'hitSlop',
    'onBegin',
    'onStart',
    'onEnd',
    'onFinalize',
    'onTouchesDown',
    'onTouchesMove',
    'onTouchesUp',
    'onTouchesCancelled',
  ]) {
    gesture[method] = () => gesture
  }

  return gesture
}

function setGestureHandlerEnabled(enabled: boolean) {
  getGestureHandler().set({
    enabled,
    GestureDetector: enabled ? ({ children }: any) => children : null,
    Gesture: enabled
      ? {
          Tap: createGestureStub,
          LongPress: createGestureStub,
          Manual: createGestureStub,
          Exclusive: (...gestures: any[]) => gestures[0],
        }
      : null,
    ScrollView: null,
  })
}

function resetGestureHandlerFreeze() {
  delete getGestures().freeze
}

beforeEach(() => {
  resetGestureHandlerFreeze()
  setGestureHandlerEnabled(false)
})

afterEach(() => {
  resetGestureHandlerFreeze()
  setGestureHandlerEnabled(false)
})

describe('styled(Button) disabled hook stability', () => {
  test.each([false, true])(
    'does not throw when disabled toggles inside a ref prop wrapper (RNGH enabled: %s)',
    (gestureEnabled) => {
      setGestureHandlerEnabled(gestureEnabled)

      const app = (disabled: boolean) => (
        <ThestralUIProvider config={config} defaultTheme="light">
          <WrappedButton disabled={disabled} />
        </ThestralUIProvider>
      )

      const rendered = render(app(false))

      expect(() => {
        rendered.rerender(app(true))
      }).not.toThrow()
    }
  )

  test('resets the native accessibility state when re-enabled', () => {
    const app = (disabled: boolean) => (
      <ThestralUIProvider config={config} defaultTheme="light">
        <TestButton testID="target-button" disabled={disabled} />
      </ThestralUIProvider>
    )

    const rendered = render(app(true))
    const getTarget = () =>
      rendered
        .UNSAFE_getAllByProps({ testID: 'target-button' })
        .find((node) => 'aria-disabled' in node.props)!

    expect(getTarget().props['aria-disabled']).toBe(true)

    rendered.rerender(app(false))

    expect(getTarget().props['aria-disabled']).toBe(false)
  })
})
