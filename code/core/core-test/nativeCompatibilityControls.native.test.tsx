import { expect, test, vi } from 'vitest'
vi.mock('react-native', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-native')>()),
  Switch: function SystemSwitch() {
    return null
  },
  ActivityIndicator: function SystemActivityIndicator() {
    return null
  },
}))
import { createElement, type ComponentType } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import * as native from 'react-native'
import * as compat from '@thestralui/react-native-web'

test.each([
  'Pressable',
  'ScrollView',
  'TextInput',
  'Image',
  'Switch',
  'ActivityIndicator',
] as const)(
  'renders the original system %s behind the mobile compatibility boundary',
  async (control) => {
    const Component = compat[control] as ComponentType<any>
    const Host = native[control] as ComponentType<any>
    const event = vi.fn()
    const ref = vi.fn()
    const style = control === 'Pressable' ? () => ({ opacity: 0.4 }) : [{ width: 92 }]
    let tree!: ReactTestRenderer
    await act(async () => {
      tree = create(
        createElement(Component, {
          testID: control,
          accessibilityLabel: 'Reader label',
          onLayout: event,
          style,
          ref,
        })
      )
    })
    try {
      const host = tree.root.findByType(Host)
      expect(host.type).toBe(Host)
      expect(host.props.testID).toBe(control)
      expect(host.props.accessibilityLabel).toBe('Reader label')
      expect(host.props.onLayout).toBe(event)
      expect(host.props.style).toBe(style)
      expect(host.props.ref).toBe(ref)
      expect(Component).not.toBe(Host)
    } finally {
      await act(async () => tree.unmount())
    }
  }
)
