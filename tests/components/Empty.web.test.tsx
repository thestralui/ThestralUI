import '@testing-library/jest-dom'

import { defaultConfig } from 'thestralui/presets/v6'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Empty } from '@thestralui/private-ui/empty'
import { render, within } from '@testing-library/react'
import { expect, test } from 'vitest'

const config = createThestralUI(defaultConfig)

test('a list item exposes a labelled group, heading, description and action', () => {
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <ul dir="rtl">
        <li>
          <Empty aria-labelledby="empty-title" aria-describedby="empty-description">
            <Empty.Icon>
              <svg role="img" aria-label="Envelope" />
            </Empty.Icon>
            <Empty.Title id="empty-title">No messages</Empty.Title>
            <Empty.Description id="empty-description">
              New messages will appear here.
            </Empty.Description>
            <Empty.Actions>
              <button type="button">Compose</button>
            </Empty.Actions>
          </Empty>
        </li>
      </ul>
    </ThestralUIProvider>
  )

  const group = within(view.getByRole('listitem')).getByRole('group', {
    name: 'No messages',
  })
  expect(group).toHaveAccessibleDescription('New messages will appear here.')
  expect(within(group).getByRole('heading', { level: 2 })).toHaveTextContent(
    'No messages'
  )
  expect(within(group).queryByRole('img')).toBeNull()
  expect(within(group).getByRole('img', { hidden: true })).toBeInTheDocument()
  expect(within(group).getByRole('button', { name: 'Compose' })).toBeEnabled()
})
