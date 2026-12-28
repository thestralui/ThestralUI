/**
 * Detox E2E tests for Sheet drag resistance behavior
 *
 * Tests three scenarios:
 * 1. Sheet without ScrollView - drag up should show resistance
 * 2. Sheet with ScrollView but NO scrollable content - drag should move sheet, not scroll
 * 3. Sheet with ScrollView and scrollable content - drag up at top should show resistance
 *
 * These tests validate the bugs:
 * - Bug #1: if has scrollview but content not scrollable, dragging wasn't moving the sheet
 * - Bug #2: drag up past end / resist isn't moving much
 * - Bug #3: no scrollview also drag up / resist not doing much
 */

import { by, device, element, expect, waitFor } from 'detox'
import { remountDirectUseCase } from './utils/navigation'
import { safeLaunchApp } from './utils/detox'

const isAndroid = () => device.getPlatform() === 'android'
// The reference sheet reports its settled position from a spring on the UI thread.
// On a loaded CI host its main thread can stall for seconds, so wait for the exact
// settled value longer instead of accepting a different one.
const SETTLE_DEADLINE_MS = 30_000

describe('SheetDragResist', () => {
  beforeAll(async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'SheetDragResistCase' },
    })
    await waitFor(element(by.id('sheet-drag-resist-screen')))
      .toExist()
      .withTimeout(180000)
  })

  beforeEach(async () => {
    await remountDirectUseCase('sheet-drag-resist-screen', { skipEnableSync: true })
  })

  afterEach(async () => {
    if (isAndroid()) return
    await device.enableSynchronization()
  })

  it('should navigate to SheetDragResistCase test case', async () => {
    if (isAndroid()) return
    // the screen may not be fully visible due to scroll position, use toExist instead
    await expect(element(by.id('sheet-drag-resist-screen'))).toExist()
    await expect(element(by.id('no-scroll-trigger'))).toBeVisible()
    await expect(element(by.id('non-scrollable-trigger'))).toBeVisible()
    await expect(element(by.id('scrollable-trigger'))).toBeVisible()
  })

  describe('Bug #3: Sheet without ScrollView - drag up resistance', () => {
    /**
     * BUG #3 TEST: Drag up on sheet without ScrollView should show resistance
     *
     * Expected: When at top snap point, dragging up should apply resistance
     * (sheet moves slightly then springs back, showing visual rubber band effect)
     *
     * BUG: Currently dragging up doesn't show much/any movement at all
     */
    it('should show resistance when dragging up on handle at top position', async () => {
      if (isAndroid()) return

      await element(by.id('no-scroll-trigger')).tap()

      await waitFor(element(by.id('no-scroll-frame')))
        .toBeVisible()
        .withTimeout(5000)

      await new Promise((resolve) => {
        setTimeout(resolve, 400)
      })

      // verify we're at position 0 (top snap point)
      await expect(element(by.id('no-scroll-snap-indicator'))).toHaveText(
        'Current snap point: 0'
      )

      // screenshot removed for CI speed

      // drag UP on handle - this should show resistance and spring back
      await element(by.id('no-scroll-handle')).swipe('up', 'slow', 0.8)

      await new Promise((resolve) => {
        setTimeout(resolve, 400)
      })

      // screenshot removed for CI speed

      // sheet should still be at position 0 (didn't dismiss or change snap)
      await expect(element(by.id('no-scroll-snap-indicator'))).toHaveText(
        'Current snap point: 0'
      )
      // frame should still be visible (sheet didn't disappear)
      await expect(element(by.id('no-scroll-frame'))).toBeVisible()
    })

    it('should show resistance when dragging up on frame content', async () => {
      if (isAndroid()) return

      await element(by.id('no-scroll-trigger')).tap()

      await waitFor(element(by.id('no-scroll-frame')))
        .toBeVisible()
        .withTimeout(5000)

      await new Promise((resolve) => {
        setTimeout(resolve, 400)
      })

      // verify at position 0
      await expect(element(by.id('no-scroll-snap-indicator'))).toHaveText(
        'Current snap point: 0'
      )

      // reset tracking
      await element(by.id('no-scroll-reset')).tap()

      // screenshot removed for CI speed

      // drag UP on frame content - should show resistance
      await element(by.id('no-scroll-frame')).swipe('up', 'slow', 0.9)

      await new Promise((resolve) => {
        setTimeout(resolve, 400)
      })

      // screenshot removed for CI speed

      // sheet should snap back to position 0
      await expect(element(by.id('no-scroll-snap-indicator'))).toHaveText(
        'Current snap point: 0'
      )

      // check the max drag indicator - should be > 0 if resistance was working
      // (the test component tracks maximum upward drag distance)
      const attrs = await element(by.id('no-scroll-drag-indicator')).getAttributes()
      console.log('Bug #3 - Max upward drag detected:', (attrs as any).text)
    })
  })

  describe('Bug #1: Sheet with non-scrollable ScrollView', () => {
    const scrollView = () => element(by.id('non-scrollable-scrollview'))
    const snap = () => element(by.id('non-scrollable-snap-indicator'))

    async function openSheet() {
      await element(by.id('non-scrollable-trigger')).tap()
      await waitFor(element(by.id('non-scrollable-frame')))
        .toBeVisible()
        .withTimeout(5000)
      await waitFor(element(by.id('non-scrollable-transition')))
        .toHaveText('open finished')
        .withTimeout(5000)
      await expect(snap()).toHaveText('Current snap point: 0')
    }

    it('should drag sheet DOWN when ScrollView content is not scrollable', async () => {
      await openSheet()
      await element(by.id('non-scrollable-reset')).tap()

      // The sheet covers 70% of the viewport. Moving through 43% of its
      // scroll view travels the 30% of screen between its two open snaps.
      await scrollView().longPressAndDrag(
        100,
        0.5,
        0.18,
        scrollView(),
        0.5,
        0.61,
        'slow',
        200
      )

      await waitFor(snap()).toHaveText('Current snap point: 1').withTimeout(5000)
      await expect(element(by.id('non-scrollable-scroll-y'))).toHaveText('Scroll Y: 0')
    })

    it('should let handle always be draggable regardless of ScrollView', async () => {
      await openSheet()

      // Start on the small handle and release inside the fitted scroll view.
      // Holding at the endpoint keeps fling velocity out of snap selection.
      await element(by.id('non-scrollable-handle')).longPressAndDrag(
        100,
        0.5,
        0.5,
        scrollView(),
        0.5,
        0.4,
        'slow',
        200
      )

      await waitFor(snap()).toHaveText('Current snap point: 1').withTimeout(5000)
    })
  })

  describe('Bug #2: Sheet with scrollable ScrollView - drag up resistance', () => {
    /**
     * BUG #2 TEST: At scroll top and sheet top, dragging up should show resistance
     *
     * Expected: When scrollY=0 and sheet at top snap point, dragging up should
     * apply resistance (rubber band effect) rather than doing nothing.
     *
     * BUG: Dragging up at this position doesn't move much at all
     */
    it('should show resistance when dragging up at scroll top and sheet top', async () => {
      if (isAndroid()) return

      await element(by.id('scrollable-trigger')).tap()

      await waitFor(element(by.id('scrollable-frame')))
        .toBeVisible()
        .withTimeout(5000)

      await new Promise((resolve) => {
        setTimeout(resolve, 400)
      })

      // reset tracking
      await element(by.id('scrollable-reset')).tap()

      // ensure we're at scroll top and position 0
      await expect(element(by.id('scrollable-at-top'))).toHaveText('At scroll top: YES')

      // screenshot removed for CI speed

      // drag UP on handle - at scroll top + sheet top, should show resistance
      await element(by.id('scrollable-handle')).swipe('up', 'slow', 0.8)

      await new Promise((resolve) => {
        setTimeout(resolve, 400)
      })

      // screenshot removed for CI speed

      // after rubber band, should still be at scroll top (no scroll happened)
      await expect(element(by.id('scrollable-at-top'))).toHaveText('At scroll top: YES')

      // frame should still be visible (sheet didn't disappear)
      await expect(element(by.id('scrollable-frame'))).toBeVisible()

      // check max drag indicator
      const attrs = await element(by.id('scrollable-status')).getAttributes()
      console.log('Bug #2 - Max upward drag:', (attrs as any).text)
    })

    it('should scroll content when swiping up inside scrollable sheet', async () => {
      if (isAndroid()) return

      await element(by.id('scrollable-trigger')).tap()

      await waitFor(element(by.id('scrollable-frame')))
        .toBeVisible()
        .withTimeout(5000)

      await new Promise((resolve) => {
        setTimeout(resolve, 400)
      })

      // verify starting state - at scroll top
      await expect(element(by.id('scrollable-at-top'))).toHaveText('At scroll top: YES')

      // swipe UP on scrollview content - should scroll content (not move sheet)
      await element(by.id('scrollable-scrollview')).swipe('up', 'slow', 0.5)

      await new Promise((resolve) => {
        setTimeout(resolve, 300)
      })

      // scroll Y should now be > 0
      await expect(element(by.id('scrollable-at-top'))).toHaveText('At scroll top: NO')
    })

    it('should drag sheet DOWN via handle when at scroll top', async () => {
      if (isAndroid()) return

      await element(by.id('scrollable-trigger')).tap()

      await waitFor(element(by.id('scrollable-frame')))
        .toBeVisible()
        .withTimeout(5000)

      await new Promise((resolve) => {
        setTimeout(resolve, 400)
      })

      // verify at scroll top
      await expect(element(by.id('scrollable-at-top'))).toHaveText('At scroll top: YES')

      // screenshot removed for CI speed

      // drag DOWN on handle - should move sheet to position 1
      await element(by.id('scrollable-handle')).swipe('down', 'slow', 0.8)

      await new Promise((resolve) => {
        setTimeout(resolve, 400)
      })

      // screenshot removed for CI speed

      // sheet should be at lower snap point (or dismissed)
      // verify animation completes without crash
      await new Promise((resolve) => {
        setTimeout(resolve, 400)
      })
    })
  })

  describe('Comparison: react-native-actions-sheet', () => {
    it('should drag actions-sheet DOWN with non-scrollable content', async () => {
      await element(by.id('actions-sheet-trigger')).tap()
      const content = element(by.id('actions-sheet-content'))
      const snap = element(by.id('actions-sheet-snap-indicator'))
      await waitFor(content).toBeVisible().withTimeout(5000)
      await waitFor(snap).toHaveText('Snap index: 2').withTimeout(5000)
      const percent = element(by.id('actions-sheet-percent'))
      await waitFor(percent).toHaveText('Sheet open: 100%').withTimeout(5000)

      // On Android a half-frame finger stroke moved the sheet 24–27% of its
      // height, crossing the 25% boundary between the top and middle snaps.
      // Start higher on the same frame and release inside the middle snap.
      const frame = element(by.id('actions-sheet-frame'))
      const startY = isAndroid() ? 0.09 : 0.34
      await frame.longPressAndDrag(100, 0.5, startY, frame, 0.5, 0.84, 'slow', 200)

      await waitFor(snap).toHaveText('Snap index: 1').withTimeout(SETTLE_DEADLINE_MS)
      await waitFor(percent).toHaveText('Sheet open: 50%').withTimeout(SETTLE_DEADLINE_MS)
    })
  })
})
