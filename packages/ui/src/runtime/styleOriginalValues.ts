import { getRuntime } from './runtime'

// Raw style values precede token and unit normalization. A style can cross
// entry boundaries, so readers share the same weak keys until disposal.
export function styleOriginalValues() {
  return (getRuntime().originals ??= new WeakMap())
}
