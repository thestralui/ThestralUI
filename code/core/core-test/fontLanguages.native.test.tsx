import { createElement } from 'react'
import { render } from '@testing-library/react-native'
import { expect, test } from 'vitest'
import { FontLanguage } from '../web/src/views/FontLanguage.native'
import { useConfiguration } from '../web/src/contexts/ComponentContext'
test('nested language overrides keep the other configured families', () => {
  let language: unknown
  function Read() {
    language = useConfiguration().language
    return null
  }
  render(
    createElement(
      FontLanguage,
      { body: 'fr', heading: 'en' },
      createElement(FontLanguage, { heading: 'es' }, <Read />)
    )
  )
  expect(language).toEqual({ body: 'fr', heading: 'es' })
})
