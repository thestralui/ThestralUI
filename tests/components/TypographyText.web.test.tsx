import './configure'
import { render } from '@testing-library/react'
import { TypographyProvider } from 'thestralui/styling'
import { expect, test } from 'vitest'
import Text from '@thestralui/web/rendering/Text/index'

test('a web text root uses the app body role while nested text inherits its parent', () => {
  const view = render(
    <TypographyProvider bodyFamily="Editorial" wide scale={1.25}>
      <Text testID="root">
        A <Text testID="nested">phrase</Text>
      </Text>
    </TypographyProvider>
  )
  const root = view.getByTestId('root')
  expect(getComputedStyle(root).fontSize).toBe('1.25rem')
  expect(getComputedStyle(root).fontFamily).toBe('Editorial')
  expect(view.getByTestId('nested').style.fontSize).not.toBe('1.25rem')
})
