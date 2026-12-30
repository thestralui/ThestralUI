import { afterEach, describe, expect, test, vi } from 'vitest'
import { Linking } from '@thestralui/web/device/Linking/index'

describe('apis/Linking', () => {
  describe('openURL', () => {
    afterEach(() => vi.restoreAllMocks())

    test('calls open with a url and target', async () => {
      const open = vi.spyOn(window, 'open').mockReturnValue(null)
      await Linking.openURL('http://foo.com', 'target_name')
      expect(open).toHaveBeenCalledExactlyOnceWith(
        'http://foo.com/',
        'target_name',
        'noopener'
      )
    })

    test('defaults target to _blank if not provided', async () => {
      const open = vi.spyOn(window, 'open').mockReturnValue(null)
      await Linking.openURL('http://foo.com')
      expect(open).toHaveBeenCalledExactlyOnceWith(
        'http://foo.com/',
        '_blank',
        'noopener'
      )
    })

    test('accepts undefined as a target', async () => {
      const open = vi.spyOn(window, 'open').mockReturnValue(null)
      await Linking.openURL('http://foo.com', undefined)
      expect(open).toHaveBeenCalledExactlyOnceWith(
        'http://foo.com/',
        undefined,
        'noopener'
      )
    })
  })
})
