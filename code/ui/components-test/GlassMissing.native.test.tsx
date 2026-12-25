import { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { loadGlass, mockGlassPlatform } from './glassNativeFixture'
import { collectNativeFailures } from './nativeControlDiagnostics'

test('a missing iOS 26 glass module reports the failure and keeps the authored content', async () => {
  mockGlassPlatform('ios')
  const { Platform } = await import('react-native')
  Object.assign(Platform, { Version: '26.2' })
  vi.stubGlobal('expo', { modules: {} })
  let failures: string[] = []
  const screen = await loadGlass(undefined, 'light', undefined, async (Glass, View) => {
    vi.stubEnv('NODE_ENV', 'production')
    failures = await collectNativeFailures()
    return (
      <Glass.Group>
        <Glass>
          <View testID="draft" />
        </Glass>
      </Glass.Group>
    )
  })
  try {
    expect(failures.join(' ')).toContain('Missing native module')
    expect(screen.tree.toJSON()).toMatchObject({ props: { testID: 'draft' } })
  } finally {
    await act(async () => screen.tree.unmount())
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  }
})
