import { runBrowserSpec } from './i18n/browser-gate'
import type { Gate } from './run'

export default {
  name: 'rtl-keyboard',
  description: 'Verify directional keyboard interaction in RTL component groups.',
  run: () => runBrowserSpec('RtlKeyboard.spec.ts'),
} satisfies Gate
