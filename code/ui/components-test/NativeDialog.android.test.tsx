import './nativeDialogContracts'
import { resolveControl } from '@thestralui/constants'
import { expect, test } from 'vitest'

test('Android Popover uses the Material dialog window independently of the sheet host', () => {
  const dialog = resolveControl('Dialog')
  expect(dialog).toMatchObject({
    kind: 'native',
    module: 'ThestralMaterialControls',
    view: 'MaterialDialogView',
  })
  expect(resolveControl('Popover')).toEqual(dialog)
  expect(resolveControl('Sheet')).not.toEqual(dialog)
})
