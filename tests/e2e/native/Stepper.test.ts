import { by, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

describe('Stepper', () => {
  it('adjusts the number and displays the system control', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'StepperCase' },
    })
    const add = element(by.id('guests-increase'))
    await waitFor(add).toBeVisible().withTimeout(180000)
    await withSync(() => add.tap())
    await expect(element(by.id('guests-value'))).toHaveText('3')
    await withSync(() => element(by.id('guests-decrease')).tap())
    await expect(element(by.id('guests-value'))).toHaveText('2')
    await expect(element(by.id('bags-host'))).toBeVisible()
  })
})
