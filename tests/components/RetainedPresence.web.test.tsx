import { Animate } from '@thestralui/animate'
import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
test('an unanimated DOM child cannot be focused when retained after exit', () => {
  const scene = (present: boolean) => (
    <Animate type="presence" keepChildrenMounted present={present}>
      <button type="button">Save</button>
    </Animate>
  )
  const page = render(scene(true))
  const button = page.getByRole('button')
  page.rerender(scene(false))
  expect(button.isConnected).toBe(true)
  expect(button.closest('[inert]')).not.toBeNull()
  page.rerender(scene(true))
  expect(button.closest('[inert]')).toBeNull()
})
