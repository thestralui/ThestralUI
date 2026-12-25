import './nativeDialogContracts'
import { resolveControl } from '@thestralui/constants'
import { expect, test } from 'vitest'

test('iOS Dialog and Popover use the same UIKit presentation host as Sheet', () => {
  const sheet = resolveControl('Sheet')
  expect(sheet).toMatchObject({ kind: 'native', module: 'ThestralPresentation' })
  expect(resolveControl('Dialog')).toEqual(sheet)
  expect(resolveControl('Popover')).toEqual(sheet)
})
