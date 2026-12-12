import type { ReactTestInstance } from 'react-test-renderer'

export function isNativeHost(node: ReactTestInstance, name: string) {
  return node.type === name
}
