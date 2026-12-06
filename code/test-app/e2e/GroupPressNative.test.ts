/**
 * Native tests for group-press styles
 * Tests both unnamed and named groups, with and without transition
 * Verifies actual pixel colors change correctly
 */

import { by, element, expect, waitFor } from 'detox'
import * as assert from 'assert'
import { remountDirectUseCase } from './utils/navigation'
import { getDominantColor, isBlueish, formatRGB } from './utils/colors'
import { safeLaunchApp } from './utils/detox'

async function tapGroup(target: string, index: number) {
  const releases = element(by.id(`group${index}-press-out`))
  await expect(releases).toHaveText('Out: 0')
  await element(by.id(target)).tap()
  await waitFor(releases).toHaveText('Out: 1').withTimeout(5000)
}

describe('GroupPressNative', () => {
  beforeAll(async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'GroupPressNative' },
    })
    await waitFor(element(by.id('group-press-native-root')))
      .toExist()
      .withTimeout(180000)
  })

  beforeEach(async () => {
    await remountDirectUseCase('group-press-native-root')
  })

  it('should render the test case screen', async () => {
    await expect(element(by.id('group-press-native-root'))).toExist()
    await expect(element(by.id('group-child-no-transition'))).toExist()
    await expect(element(by.id('group-child-with-transition'))).toExist()
    await expect(element(by.id('named-group-child-no-transition'))).toExist()
    await expect(element(by.id('named-group-child-with-transition'))).toExist()
  })

  describe('unnamed group without transition', () => {
    it('should show blue at rest and return to blue after press', async () => {
      // verify starts blue
      const beforeScreenshot = await element(
        by.id('group-child-no-transition')
      ).takeScreenshot('group1-before')
      const beforeColor = getDominantColor(beforeScreenshot)
      assert.ok(
        isBlueish(beforeColor),
        `Expected blue before tap, got ${formatRGB(beforeColor)}`
      )

      // tap the group
      await tapGroup('group-no-transition', 1)

      // verify returns to blue after release
      const afterScreenshot = await element(
        by.id('group-child-no-transition')
      ).takeScreenshot('group1-after')
      const afterColor = getDominantColor(afterScreenshot)
      assert.ok(
        isBlueish(afterColor),
        `Expected blue after tap, got ${formatRGB(afterColor)}`
      )

      // verify press events fired and not stuck
      await expect(element(by.id('group1-press-in'))).toHaveText('In: 1')
      await expect(element(by.id('group1-press-out'))).toHaveText('Out: 1')
      await expect(element(by.id('group1-is-pressed'))).toHaveText('P: N')
    })
  })

  describe('unnamed group with transition', () => {
    it('should show blue at rest and return to blue after press', async () => {
      // verify starts blue
      const beforeScreenshot = await element(
        by.id('group-child-with-transition')
      ).takeScreenshot('group2-before')
      const beforeColor = getDominantColor(beforeScreenshot)
      assert.ok(
        isBlueish(beforeColor),
        `Expected blue before tap, got ${formatRGB(beforeColor)}`
      )

      // tap the group
      await tapGroup('group-with-transition', 2)

      // verify returns to blue after release
      const afterScreenshot = await element(
        by.id('group-child-with-transition')
      ).takeScreenshot('group2-after')
      const afterColor = getDominantColor(afterScreenshot)
      assert.ok(
        isBlueish(afterColor),
        `Expected blue after tap, got ${formatRGB(afterColor)}`
      )

      // verify press events fired and not stuck
      await expect(element(by.id('group2-press-in'))).toHaveText('In: 1')
      await expect(element(by.id('group2-press-out'))).toHaveText('Out: 1')
      await expect(element(by.id('group2-is-pressed'))).toHaveText('P: N')
    })
  })

  describe('named group without transition', () => {
    it('should show blue at rest and return to blue after press', async () => {
      // verify starts blue
      const beforeScreenshot = await element(
        by.id('named-group-child-no-transition')
      ).takeScreenshot('group3-before')
      const beforeColor = getDominantColor(beforeScreenshot)
      assert.ok(
        isBlueish(beforeColor),
        `Expected blue before tap, got ${formatRGB(beforeColor)}`
      )

      // tap the group
      await tapGroup('named-group-no-transition', 3)

      // verify returns to blue after release
      const afterScreenshot = await element(
        by.id('named-group-child-no-transition')
      ).takeScreenshot('group3-after')
      const afterColor = getDominantColor(afterScreenshot)
      assert.ok(
        isBlueish(afterColor),
        `Expected blue after tap, got ${formatRGB(afterColor)}`
      )

      // verify press events fired
      await expect(element(by.id('group3-press-in'))).toHaveText('In: 1')
      await expect(element(by.id('group3-press-out'))).toHaveText('Out: 1')
    })
  })

  describe('named group with transition', () => {
    it('should show blue at rest and return to blue after press', async () => {
      // verify starts blue
      const beforeScreenshot = await element(
        by.id('named-group-child-with-transition')
      ).takeScreenshot('group4-before')
      const beforeColor = getDominantColor(beforeScreenshot)
      assert.ok(
        isBlueish(beforeColor),
        `Expected blue before tap, got ${formatRGB(beforeColor)}`
      )

      // tap the group
      await tapGroup('named-group-with-transition', 4)

      // verify returns to blue after release
      const afterScreenshot = await element(
        by.id('named-group-child-with-transition')
      ).takeScreenshot('group4-after')
      const afterColor = getDominantColor(afterScreenshot)
      assert.ok(
        isBlueish(afterColor),
        `Expected blue after tap, got ${formatRGB(afterColor)}`
      )

      // verify press events fired
      await expect(element(by.id('group4-press-in'))).toHaveText('In: 1')
      await expect(element(by.id('group4-press-out'))).toHaveText('Out: 1')
    })
  })
})
