process.env.THESTRALUI_TARGET = 'web'

// a styled() layer over the Button skin resolves style props itself, so text
// styles like color never reached the skin's label: the label kept the theme
// color while a plain Button got the authored one.
import { render } from '@testing-library/react'
import React from 'react'
import { expect, test } from 'vitest'

import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI, styled } from 'thestralui/styling'
import { Button } from '@thestralui/ui/components/actions/button/button.skin'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

const Restyled = styled(Button, { borderRadius: 4 })

function labelColor(element: React.ReactElement) {
  const { getByText } = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      {element}
    </ThestralUIProvider>
  )
  return getByText('label').className
}

test('a restyled Button gives its label the authored text styles', () => {
  const plain = labelColor(<Button color="red">label</Button>)
  document.body.innerHTML = ''
  const restyled = labelColor(<Restyled color="red">label</Restyled>)
  const colorClass = (className: string) =>
    className.split(' ').find((c) => c.startsWith('_c-'))
  expect(colorClass(plain)).toBeTruthy()
  expect(colorClass(restyled)).toBe(colorClass(plain))
})
