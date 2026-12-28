const React = require('react')
const { act, create } = require('react-test-renderer')
const Screen = require('./Screen').default
const { test, expect } = globalThis

test('renders the packed screen into a native text host', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  let screen
  await act(async () => {
    screen = create(React.createElement(Screen))
  })
  try {
    const hosts = screen.root.findAll(
      (node) => typeof node.type === 'string' && node.props.testID === 'packed-title'
    )
    expect(hosts).toHaveLength(1)
    expect(hosts[0].type).toMatch(/Text/)
    expect(hosts[0].children).toEqual(['Packed native screen'])
  } finally {
    await act(async () => screen.unmount())
  }
})
