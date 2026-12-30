import { expect, test } from 'vitest'

import { createVariable } from '@thestralui/ui/styling/createVariable'
import { variableToCSS } from '../../packages/thestralui/src/setup/styling/helpers/registerCSSVariable'

test(`ensures unitless variables in CSS don't add px suffix`, () => {
  expect(
    variableToCSS(
      createVariable({
        key: `zi`,
        name: `zi`,
        val: 1,
      }),
      true
    )
  ).toBe('--zi:1')
})

test(`custom prefix is added to css variable`, () => {
  const previousPrefix = process.env.THESTRALUI_CSS_VARIABLE_PREFIX

  try {
    process.env.THESTRALUI_CSS_VARIABLE_PREFIX = 'custom-'

    expect(
      variableToCSS(
        createVariable({
          key: `zi`,
          name: `zi`,
          val: 1,
        }),
        true
      )
    ).toBe('--custom-zi:1')
  } finally {
    if (previousPrefix === undefined) {
      delete process.env.THESTRALUI_CSS_VARIABLE_PREFIX
    } else {
      process.env.THESTRALUI_CSS_VARIABLE_PREFIX = previousPrefix
    }
  }
})
