import { checkDrawnDialogWidth } from './nativeDialogContracts'
import { resolveControl } from '@thestralui/constants'
import { expect, test } from 'vitest'

test('Android Popover shares the Material window host with Dialog independently of Sheet', () => {
  const dialog = resolveControl('Dialog')
  expect(dialog).toMatchObject({
    kind: 'native',
    module: 'ThestralMaterialControls',
    view: 'MaterialDialogView',
  })
  expect(resolveControl('Popover')).toEqual(dialog)
  expect(resolveControl('Sheet')).not.toEqual(dialog)
})

test('drawn Dialog measures wrapped text at the final card width', checkDrawnDialogWidth)
