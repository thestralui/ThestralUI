import { createElement } from 'react'
import { render } from '@testing-library/react-native'
import { expect, test, vi } from 'vitest'
import { FontLanguage } from '../web/src/views/FontLanguage.native'
import { useConfiguration } from '../web/src/contexts/ComponentContext'
test('nested language overrides keep the other configured families', () => {
  const language = vi.fn()
  function Read() {
    language(useConfiguration().language)
    return null
  }
  render(
    createElement(
      FontLanguage,
      { body: 'fr', heading: 'en' },
      createElement(FontLanguage, { heading: 'es' }, <Read />)
    )
  )
  expect(language).toHaveBeenCalledWith({ body: 'fr', heading: 'es' })
})
