import { expectTypeOf, test } from 'vitest'
import type { GlassButtonProps } from 'thestralui/glass/action'
import type { ThestralUIElement } from 'thestralui/styling'
import type { useListItem } from '@thestralui/ui/components/data-display/list-item/index'

test('glass controls accept a typed native host ref', () => {
  expectTypeOf<GlassButtonProps['ref']>().toEqualTypeOf<
    React.Ref<ThestralUIElement> | undefined
  >()
})
test('generated focus and semantics are available from useListItem', () => {
  type Row = ReturnType<typeof useListItem<{ title: string; checked: boolean }>>['props']
  expectTypeOf<Row>().toHaveProperty('role')
  expectTypeOf<Row>().toHaveProperty('onKeyDown')
  expectTypeOf<Row>().toHaveProperty('tabIndex')
  expectTypeOf<Row>().toHaveProperty('aria-checked')
  expectTypeOf<Row>().toHaveProperty('aria-labelledby')
  expectTypeOf<Row>().toHaveProperty('accessibilityState')
})
