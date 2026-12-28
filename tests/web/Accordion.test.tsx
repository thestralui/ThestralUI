import { expect, test } from '@playwright/test'

import { setupPage } from './test-utils'

test('the open trigger names its authored panel and the closed trigger has no dangling reference', async ({
  page,
}) => {
  await setupPage(page, { name: 'AccordionDefaultOpenCase', type: 'useCase' })
  const first = page.getByTestId('def-trigger')
  const second = page.getByTestId('def-trigger2')
  await expect(first).toHaveAttribute('aria-controls', 'def-content')
  await expect(page.getByTestId('def-content')).toHaveAttribute(
    'aria-labelledby',
    'def-trigger'
  )
  await expect(second).not.toHaveAttribute('aria-controls')
  await second.click()
  await expect(second).toHaveAttribute('aria-controls', 'def-content2')
  await expect(page.getByTestId('def-content2')).toHaveAttribute(
    'aria-labelledby',
    'def-trigger2'
  )
})

// regression: Accordion.HeightAnimator used height:'auto' for the open-but-not-
// yet-measured state. with a transition set, the CSS animation driver writes
// height inline and cannot tween out of 'auto', so the wrapper froze at
// height:auto -> collapsed to 0. the content (absolutely positioned) then spilled
// out of layout and rendered below the last item, and nothing animated.
for (const animationDriver of ['css', 'reanimated', 'motion']) {
  test(`${animationDriver}: default-open layout never collapses on its first frames`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      globalThis['__accordionFirstFrames'] = []
      // the sampling window starts at the first frame the accordion exists, not
      // at script init — under load the page can take longer than any fixed
      // budget to appear, and a window that expires early would assert on an
      // empty array (a vacuous pass/fail)
      let firstSampleAt: number | null = null
      const sample = () => {
        const wrapper = document.getElementById('def-height')
        const content = document.getElementById('def-content')
        const marker = document.getElementById('after-accordion-marker')
        if (wrapper && content && marker) {
          if (firstSampleAt === null) firstSampleAt = performance.now()
          const wrapperRect = wrapper.getBoundingClientRect()
          const contentRect = content.getBoundingClientRect()
          const markerRect = marker.getBoundingClientRect()
          globalThis['__accordionFirstFrames'].push({
            wrapperHeight: wrapperRect.height,
            contentBottom: contentRect.y + contentRect.height,
            markerY: markerRect.y,
          })
        }
        if (firstSampleAt === null || performance.now() - firstSampleAt < 1200) {
          requestAnimationFrame(sample)
        }
      }
      requestAnimationFrame(sample)
    })

    await setupPage(page, {
      name: 'AccordionDefaultOpenCase',
      type: 'useCase',
      searchParams: { animationDriver },
    })
    await page.waitForFunction(
      () => globalThis['__accordionFirstFrames'].length > 20,
      undefined,
      { timeout: 30_000 }
    )

    const frames = await page.evaluate<
      Array<{ wrapperHeight: number; contentBottom: number; markerY: number }>
    >(() => globalThis['__accordionFirstFrames'])
    expect(frames.length).toBeGreaterThan(20)
    expect(
      Math.min(...frames.map(({ wrapperHeight }) => wrapperHeight)),
      JSON.stringify(frames)
    ).toBeGreaterThan(10)
    expect(
      Math.min(...frames.map(({ markerY, contentBottom }) => markerY - contentBottom))
    ).toBeGreaterThanOrEqual(-2)

    const closing = await page.evaluate(async () => {
      const trigger = document.getElementById('def-trigger')
      const wrapper = document.getElementById('def-height')
      if (!trigger || !wrapper) throw new Error('default-open accordion nodes missing')

      const openHeight = wrapper.getBoundingClientRect().height
      trigger.click()
      const heights: number[] = []
      const startedAt = performance.now()
      do {
        await new Promise(requestAnimationFrame)
        heights.push(wrapper.getBoundingClientRect().height)
      } while (performance.now() - startedAt < 450)
      return {
        openHeight,
        heights,
      }
    })

    expect(
      closing.heights.some((height) => height > 1 && height < closing.openHeight - 1),
      JSON.stringify(closing)
    ).toBe(true)
    expect(closing.heights.at(-1)).toBeLessThanOrEqual(1)
  })

  test(`${animationDriver}: toggling and reversing samples numeric wrapper height`, async ({
    page,
  }) => {
    await setupPage(page, {
      name: 'AccordionDefaultOpenCase',
      type: 'useCase',
      searchParams: { animationDriver },
    })

    const result = await page.evaluate(async () => {
      const trigger = document.getElementById('def-trigger2')
      const wrapper = document.getElementById('def-height2')
      const marker = document.getElementById('after-accordion-marker')
      if (!trigger || !wrapper || !marker) throw new Error('accordion test nodes missing')

      // Each driver paints on the document timeline, including Reanimated’s native height animation.
      const sampleFor = async (
        durationMs: number,
        stopAt?: (height: number) => boolean
      ) => {
        const samples: Array<{ height: number; markerY: number; at: number }> = []
        const startedAt = performance.now()
        do {
          await new Promise(requestAnimationFrame)
          const height = Number.parseFloat(getComputedStyle(wrapper).height)
          samples.push({
            height,
            markerY: marker.getBoundingClientRect().y,
            at: performance.now(),
          })
          if (stopAt?.(height)) break
        } while (performance.now() - startedAt < durationMs)
        return samples
      }

      trigger.click()
      const opening = await sampleFor(450)
      const initialOpenHeight = opening.at(-1)?.height ?? 0
      // once the open animation settles the wrapper releases back to auto
      // (no inline height), so content and viewport changes stay fluid
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 300)
      })
      const inlineAfterOpen = (wrapper as HTMLElement).style.height

      const resize = document.getElementById('grow-content')
      if (!resize) throw new Error('accordion resize control missing')
      resize.click()
      const resizing = await sampleFor(450)
      const openHeight = resizing.at(-1)?.height ?? 0
      const inlineAfterResize = (wrapper as HTMLElement).style.height

      trigger.click()
      // Reverse while the close is visibly in flight, within its 300 ms animation.
      const closingBeforeReverse = await sampleFor(
        300,
        (height) => height > openHeight * 0.2 && height < openHeight * 0.8
      )
      // Read the first open commit while the browser is still on the closing
      // frame. Under load the next frame can arrive after a CSS reverse ends.
      const reversal = new Promise<{ height: number; at: number }>((resolve) => {
        const observer = new MutationObserver(() => {
          if (trigger.getAttribute('aria-expanded') !== 'true') return
          observer.disconnect()
          resolve({
            height: Number.parseFloat(getComputedStyle(wrapper).height),
            at: performance.now(),
          })
        })
        observer.observe(trigger, {
          attributes: true,
          attributeFilter: ['aria-expanded'],
        })
      })
      let cssReverseMs = 0
      const recordReverse = (event: TransitionEvent) => {
        if (event.target === wrapper && event.propertyName === 'min-height') {
          cssReverseMs = event.elapsedTime * 1000
        }
      }
      wrapper.addEventListener('transitionend', recordReverse)
      const reversedAt = performance.now()
      trigger.click()
      const committed = await reversal
      const reopening = await sampleFor(450)
      wrapper.removeEventListener('transitionend', recordReverse)

      trigger.click()
      const closing = await sampleFor(450)

      return {
        opening,
        initialOpenHeight,
        inlineAfterOpen,
        resizing,
        openHeight,
        inlineAfterResize,
        closingBeforeReverse,
        committed,
        cssReverseMs,
        reversedAt,
        reopening,
        closing,
      }
    })

    expect(result.initialOpenHeight).toBeGreaterThan(10)
    expect(
      result.opening.some(
        ({ height }) => height > 1 && height < result.initialOpenHeight - 1
      )
    ).toBe(true)
    // at rest the wrapper is auto height: content growth applies immediately
    // and no inline pixel height lingers (drivers paint '' or an explicit auto)
    expect(result.inlineAfterOpen.endsWith('px')).toBe(false)
    expect(result.openHeight).toBeGreaterThan(result.initialOpenHeight)
    expect(result.inlineAfterResize.endsWith('px')).toBe(false)

    const beforeReverse = result.closingBeforeReverse.at(-1)?.height ?? 0
    const afterReverse = result.committed.height
    const reversalTiming = JSON.stringify({
      beforeReverse,
      afterReverse,
      commitMs: result.committed.at - result.reversedAt,
      firstFrameMs: result.reopening[0].at - result.reversedAt,
      cssReverseMs: result.cssReverseMs,
    })
    expect(beforeReverse, reversalTiming).toBeGreaterThan(result.openHeight * 0.2)
    expect(beforeReverse, reversalTiming).toBeLessThan(result.openHeight * 0.8)
    expect(afterReverse, reversalTiming).toBeGreaterThan(1)
    expect(afterReverse, reversalTiming).toBeLessThan(result.openHeight - 1)
    // The close keeps moving between the last sampled frame and the reverse
    // commit; allow that travel at the observed closing speed (plus one frame).
    const [previous, last] = result.closingBeforeReverse.slice(-2)
    const closingSpeed =
      previous && last
        ? Math.max(0, previous.height - last.height) / (last.at - previous.at)
        : 0
    const elapsedSinceSample = result.committed.at - (last?.at ?? result.reversedAt) + 17
    expect(Math.abs(afterReverse - beforeReverse), reversalTiming).toBeLessThan(
      Math.max(result.openHeight * 0.2, closingSpeed * elapsedSinceSample * 1.5)
    )
    if (animationDriver === 'css') {
      expect(result.cssReverseMs, reversalTiming).toBeGreaterThan(0)
    } else {
      expect(
        result.reopening.some(
          ({ height }) => height > afterReverse && height < result.openHeight - 1
        ),
        reversalTiming
      ).toBe(true)
    }
    expect(result.reopening.at(-1)?.height).toBeCloseTo(result.openHeight, 0)

    expect(
      result.closing.some(({ height }) => height > 1 && height < result.openHeight - 1)
    ).toBe(true)
    expect(result.closing.at(-1)?.height).toBeLessThanOrEqual(1)
    expect(result.closing.at(-1)?.markerY).toBeLessThan(result.closing[0]?.markerY ?? 0)
    await expect(page.locator('#def-content2')).toHaveCount(0)
  })
}

test('reanimated clears absent keys and seeds them again on reappearance', async ({
  page,
}) => {
  await setupPage(page, {
    name: 'AccordionDefaultOpenCase',
    type: 'useCase',
    searchParams: { animationDriver: 'reanimated' },
  })

  const probe = page.locator('#animated-key-probe')
  const initial = await probe.boundingBox()
  expect(initial).not.toBeNull()
  expect(initial!.height).toBeCloseTo(40, 0)

  await page.locator('#toggle-key-probe').click()
  await page.waitForTimeout(150)
  const absent = await probe.boundingBox()
  expect(absent).not.toBeNull()
  expect(absent!.height).toBeLessThanOrEqual(1)
  expect(absent!.x).toBeLessThan(initial!.x - 30)

  await page.locator('#toggle-key-probe').click()
  await page.waitForTimeout(150)
  const reappeared = await probe.boundingBox()
  expect(reappeared).not.toBeNull()
  expect(reappeared!.height).toBeCloseTo(40, 0)
  expect(reappeared!.x).toBeCloseTo(initial!.x, 0)
})
