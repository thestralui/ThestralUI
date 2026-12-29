import {
  makeTriggerId,
  useTabContent,
} from '@thestralui/ui/components/navigation/tabs/tabs.headless'
import { expect, test } from 'vitest'

test('a tab value containing whitespace remains a single label reference', () => {
  const value = 'My bookings, open'
  const { contentProps } = useTabContent({ baseId: 't', value, selectedValue: value })
  expect(contentProps['aria-labelledby'].split(/[\s,]+/)).toEqual([
    makeTriggerId('t', value),
  ])
  expect(makeTriggerId('t', value)).not.toBe(makeTriggerId('t', 'My%20bookings, open'))
})
