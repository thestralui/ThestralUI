import { expect } from '@jest/globals'
import { by, device, element, expect as detoxExpect, waitFor } from 'detox'
import { assertAppearance } from '../../support/scenarios/hierarchy'
const journey = process.env.NATIVE_CROSS_PLATFORM_JOURNEY || 'workspace-light'

it(journey, async () => {
  await device.launchApp({
    newInstance: true,
    launchArgs: {
      directUseCase: 'NativeCrossPlatformAppearance',
      disableKeyboardController: true,
      detoxEnableSynchronization: 0,
    },
  })
  const label = async (id: string) => {
    const attrs = await element(by.id(id)).getAttributes()
    if ('elements' in attrs) throw Error('duplicate ' + id)
    return attrs.text ?? attrs.label ?? ''
  }
  await waitFor(element(by.id('native-cross-platform-layout')))
    .toHaveText('Complete description')
    .withTimeout(10000)
  const scale = Number(await label('native-cross-platform-scale'))
  assertAppearance(
    journey,
    await label('native-cross-platform-appearance'),
    scale,
    await label('native-cross-platform-layout')
  )
  await detoxExpect(element(by.id('native-cross-platform-description'))).toBeVisible()
  await waitFor(element(by.id('native-cross-platform-confirm')))
    .toBeVisible()
    .whileElement(by.id('native-cross-platform-journey-scroll'))
    .scroll(160, 'down')
  await element(by.id('native-cross-platform-confirm')).tap()
  await waitFor(element(by.id('native-cross-platform-confirmed')))
    .toBeVisible()
    .whileElement(by.id('native-cross-platform-journey-scroll'))
    .scroll(160, 'down')

  const action = element(by.id('native-cross-platform-trip-action'))
  await waitFor(action)
    .toBeVisible()
    .whileElement(by.id('native-cross-platform-journey-scroll'))
    .scroll(160, 'down')
  const frame = async (id: string) => {
    const attrs = await element(by.id(id)).getAttributes()
    if (!('frame' in attrs)) throw Error('Missing frame for ' + id)
    return attrs.frame
  }
  const enlarged = journey !== 'workspace-light'
  if (enlarged && device.getPlatform() === 'ios') expect(scale).toBeCloseTo(3.571, 3)
  const titleID = enlarged
    ? 'native-cross-platform-trip-wrapped'
    : 'native-cross-platform-trip-title'
  await waitFor(element(by.id(titleID)))
    .toExist()
    .withTimeout(10000)
  const row = await frame('native-cross-platform-trip')
  const title = await frame(titleID)
  const edit = await frame('native-cross-platform-trip-action')
  for (const child of [title, edit]) {
    expect(child.width).toBeGreaterThan(0)
    expect(child.height).toBeGreaterThan(0)
    expect(child.x).toBeGreaterThanOrEqual(row.x)
    expect(child.x + child.width).toBeLessThanOrEqual(row.x + row.width)
    expect(child.y).toBeGreaterThanOrEqual(row.y)
    expect(child.y + child.height).toBeLessThanOrEqual(row.y + row.height)
  }
  if (enlarged) {
    expect(edit.y).toBeGreaterThanOrEqual(title.y + title.height)
  } else {
    expect(edit.x).toBeGreaterThanOrEqual(title.x + title.width)
  }
  await action.tap()
  await waitFor(element(by.id('native-cross-platform-trip-edited')))
    .toHaveText('Trip edited')
    .withTimeout(10000)
})
