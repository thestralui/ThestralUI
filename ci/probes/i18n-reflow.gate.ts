import { runBrowserSpec } from './i18n/browser-gate'
import type { Gate } from './run'

export default {
  name: 'i18n-reflow',
  description:
    'Check Arabic, Japanese and long German text, focus order and modal scrolling at layout zoom.',
  run: () => runBrowserSpec('Reflow.spec.ts'),
} satisfies Gate
