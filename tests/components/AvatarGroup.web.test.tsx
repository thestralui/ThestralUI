import '@testing-library/jest-dom'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { AvatarGroup } from 'thestralui/avatar-group'
import { wrap } from './controlFixture'

afterEach(cleanup)

const team = Array.from({ length: 2000 }, (_, i) => ({
  id: String(i),
  name: 'Member ' + i,
  initials: 'M',
  uri: '/member/' + i,
}))

test('requests only visible faces and keeps named fallbacks on failure', () => {
  const showAll = vi.fn()
  const view = render(wrap(<AvatarGroup people={team} showAll={showAll} />))
  expect(view.getAllByRole('img')).toHaveLength(3)
  expect(view.container.querySelectorAll('img')).toHaveLength(3)
  fireEvent.error(view.container.querySelector('img')!)
  expect(view.getByRole('img', { name: 'Member 0' })).toHaveTextContent('M')
  fireEvent.click(view.getByRole('button', { name: /1,997/ }))
  expect(showAll).toHaveBeenCalledTimes(1)
  expect(view.getAllByRole('img')).toHaveLength(3)
})

test('keeps RTL order, localizes the count and respects disabled and empty groups', () => {
  const showAll = vi.fn()
  const props = { people: team.slice(0, 3), showAll, native: true }
  const view = render(
    wrap(
      <AvatarGroup
        {...props}
        direction="rtl"
        locale="ar-EG-u-nu-arab"
        disabled
        limit={0}
      />
    )
  )
  expect(view.getByRole('img')).toHaveAccessibleName('Member 0')
  const button = view.getByRole('button', { name: /٢/ })
  expect(button).toHaveTextContent('+٢')
  fireEvent.click(button)
  expect(showAll).not.toHaveBeenCalled()
  view.rerender(wrap(<AvatarGroup {...props} limit={2} more={(n) => `Encore ${n}`} />))
  expect(view.getByRole('button')).toHaveAccessibleName('Encore 1')
  expect(view.getByRole('button')).toHaveTextContent('+1')
  view.rerender(wrap(<AvatarGroup {...props} people={[]} />))
  expect(view.queryByRole('button')).toBeNull()
  expect(view.queryByRole('img')).toBeNull()
})
