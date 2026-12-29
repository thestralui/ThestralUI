import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Toast, toast } from '@thestralui/ui/components/overlays/toast/index'
import {
  act,
  create,
  type ReactTestRenderer,
  type ReactTestInstance,
} from 'react-test-renderer'
import { expect, test } from 'vitest'
const style = (node: ReactTestInstance) =>
  Object.assign({}, ...[node.props.style].flat(Infinity))

test('long adjacent action labels can wrap onto separate lines', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree!: ReactTestRenderer
  const action = 'Send this message again after reconnecting'
  const cancel = 'Return to the previous draft instead'
  try {
    await act(async () => {
      tree = create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <Toast duration={Infinity} reducedMotion>
            <Toast.List />
          </Toast>
        </ThestralUIProvider>
      )
    })
    await act(async () => {
      toast('Timed out', { action: { label: action }, cancel: { label: cancel } })
    })
    const rows = tree.root.findAll(
      (node) =>
        typeof node.type === 'string' &&
        node.findAll((n) => n.children.includes(action)).length > 0 &&
        node.findAll((n) => n.children.includes(cancel)).length > 0
    )
    expect(style(rows.at(-1)!)).toMatchObject({ flexWrap: 'wrap' })
  } finally {
    await act(async () => tree.unmount())
    toast.dismiss()
  }
})
