import { StyleSheet } from '@thestralui/web/react-native-web-internals'
import { renderToStaticMarkup } from 'react-dom/server'
import { getApplication } from '@thestralui/web/rendering/AppRegistry/renderApplication'

declare const expect: typeof import('@jest/globals').expect
declare const test: typeof import('@jest/globals').test

test('application styles own their content and preserve the supplied nonce', () => {
  const original = StyleSheet.getSheet
  StyleSheet.getSheet = () => ({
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
    StyleSheet.getSheet = original
  }
})
