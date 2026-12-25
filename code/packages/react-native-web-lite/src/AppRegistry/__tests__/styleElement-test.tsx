import { StyleSheet } from '@thestralui/react-native-web-internals'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { getApplication } from '../renderApplication'

test('application styles own their content and preserve the supplied nonce', () => {
  const sheet = vi.spyOn(StyleSheet, 'getSheet').mockReturnValue({
    id: 'generated',
    textContent: '.card{display:flex}',
  })
  try {
    const { getStyleElement } = getApplication(() => null, {})
    const markup = renderToStaticMarkup(
      getStyleElement({
        nonce: 'test-value',
        dangerouslySetInnerHTML: { __html: 'other' },
      })
    )
    expect(markup).toBe(
      '<style nonce="test-value" id="generated">.card{display:flex}</style>'
    )
  } finally {
    sheet.mockRestore()
  }
})
