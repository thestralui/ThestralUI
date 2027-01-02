import { expect as check } from '@jest/globals'
import { by, device, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'
import { backspace, checkKeyboard, paste, pressDigit, reveal } from './utils/editor'
import { useSoftwareKeyboard } from './utils/keyboard'
import { controlParts } from './utils/navigation'

const part = controlParts('number')
const text = (name: string, value: string) =>
  waitFor(part(name)).toHaveText(value).withTimeout(5000)

async function tap(name: string) {
  await reveal('number-' + name)
  await withSync(() => part(name).tap())
}

async function decimalKeyboard() {
  // iOS decimal pads have no Return key. Moving to another field commits the draft.
  await checkKeyboard('decimal', device.getPlatform() === 'android' ? 'done' : undefined)
}

async function checkApproval(name: string, previous: string) {
  await tap('result')
  await tap('approval')
  await tap(name)
  await text(name, previous)
  await decimalKeyboard()
  await paste('number-' + name, '85')
  await text('proposal', 'Requested: 85')
  await text(name, previous)
  await tap('result')
  await tap('disable')
  await waitFor(part(name)).not.toBeFocused().withTimeout(5000)
  const attributes = await part(name).getAttributes()
  if (!('enabled' in attributes)) throw Error('Missing enabled state for ' + name)
  check(attributes.enabled).toBe(false)
}

describe('NumberField and CurrencyField', () => {
  useSoftwareKeyboard()

  beforeEach(async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'NumberFieldCase' },
    })
    await waitFor(part('mass')).toBeVisible().withTimeout(180000)
  })

  it('changes sign with the decimal keyboard open and submits localized text', async () => {
    const mass = part('mass')
    await expect(mass).toHaveLabel('Mass adjustment (kg)')
    await tap('mass')
    await decimalKeyboard()
    await withSync(() => mass.typeText('12'))
    await text('mass', '12')
    await pressDigit('number-mass', 3)
    await text('mass', '123')
    await backspace('number-mass')
    await text('mass', '12')
    await tap('mass-sign')
    await text('mass', '-12')
    await expect(mass).toBeFocused()
    await paste('number-mass', '1,2345')
    await waitFor(element(by.text('Use at most 3 decimal places')))
      .toExist()
      .withTimeout(5000)
    await paste('number-mass', '-12,50')
    await text('mass', '-12,50')
    if (device.getPlatform() === 'android') await withSync(() => mass.tapReturnKey())
    await tap('amount')
    await expect(mass).not.toBeFocused()
    await text('mass', '-12,50')
    await text('amount', '123456.70')
    await paste('number-amount', '0087.20')
    await tap('submit')
    await text('result', '-12.50 kg · INR 87.20')
    await expect(part('distance')).toHaveLabel('Distance (km)')
    await checkApproval('distance', '10200,25')
  })

  it('edits exact currency amounts, restores their markers and keeps refused Arabic digits', async () => {
    const amount = part('amount')
    await expect(amount).toHaveLabel('Amount (INR)')
    await tap('amount')
    await decimalKeyboard()
    await text('amount', '123456.70')
    await withSync(() => amount.clearText())
    await text('amount', '')
    await withSync(() => amount.typeText('87'))
    await text('amount', '87')
    await pressDigit('number-amount', 2)
    await text('amount', '872')
    await backspace('number-amount')
    await text('amount', '87')
    await paste('number-amount', '87.203')
    await waitFor(element(by.text('Use at most 2 decimal places')))
      .toExist()
      .withTimeout(5000)
    await paste('number-amount', '0087.20')
    await text('amount', '0087.20')
    if (device.getPlatform() === 'android') await withSync(() => amount.tapReturnKey())
    await tap('mass')
    await expect(amount).not.toBeFocused()
    await text('amount', '₹87.20')
    await expect(part('cost')).toHaveLabel('التكلفة (KWD)')
    await checkApproval('cost', '-١٢٣٤٫٥٦٧')
  })
})
