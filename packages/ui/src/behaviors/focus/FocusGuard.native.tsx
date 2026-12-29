import type { PropsWithChildren } from 'react'

function FocusGuards(props: PropsWithChildren<Record<string, unknown>>) {
  useFocusGuards()
  return props.children
}

function useFocusGuards() {
  return null
}

const Root = FocusGuards

export { FocusGuards, Root, useFocusGuards }
