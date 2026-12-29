import { createElement } from 'react'
import { render } from '@testing-library/react-native'
import { expect, test, vi } from 'vitest'
import { FontLanguage } from '@thestralui/ui/styling/typography/FontLanguage.native'
import { useConfiguration } from '@thestralui/ui/styling/ComponentContext'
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
