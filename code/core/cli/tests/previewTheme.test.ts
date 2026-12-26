import { afterEach, expect, test, vi } from 'vitest'
import { previewTheme } from '../src/preview-theme'

const launch = vi.hoisted(() => vi.fn())
vi.mock('open', () => ({ default: launch }))

afterEach(() => {
  vi.restoreAllMocks()
  launch.mockReset()
})

test('preview sends the full encoded theme to the default browser once', async () => {
  vi.spyOn(console, 'info').mockImplementation(() => {})
  const theme = '{"light":{"color":"#123456"}}'
  const url = 'https://example.org/preview?from=cli&mode=theme'
  await previewTheme({ theme, url })
  expect(launch).toHaveBeenCalledExactlyOnceWith(
    url + '#theme=' + encodeURIComponent(Buffer.from(theme).toString('base64'))
  )
})

test('printing the preview URL does not open a browser', async () => {
  const log = vi.spyOn(console, 'info').mockImplementation(() => {})
  await previewTheme({ print: true, url: 'https://example.org/' })
  expect(log).toHaveBeenCalledWith('https://example.org/')
  expect(launch).not.toHaveBeenCalled()
})
