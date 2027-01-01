import { by, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

describe('AvatarGroup', () => {
  it('reveals only the requested members in both looks', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'AvatarGroupCase' },
    })
    const more = element(by.id('team-more'))
    await waitFor(more).toBeVisible().withTimeout(180000)
    await expect(element(by.id('team-maya'))).toHaveLabel('Maya Lee')
    await expect(element(by.id('team-sam'))).not.toExist()
    await withSync(() => more.tap())
    await expect(element(by.id('team-sam'))).toHaveLabel('Sam Jones')
    await withSync(() => element(by.id('members-more')).tap())
    await expect(element(by.id('members-ali'))).toHaveLabel('علي')
  })
})
