import { expect } from '@jest/globals'
import { waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'
import { controlParts } from './utils/navigation'

const part = controlParts('panes')

async function frame(name: string) {
  const attributes = await part(name).getAttributes()
  if (!('frame' in attributes)) throw Error('Missing frame for ' + name)
  return attributes.frame
}

describe('ResizablePanes', () => {
  it('resizes the first pane from either side and leaves the other pane visible', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'ResizablePanesCase' },
    })
    await waitFor(part('drawn-first')).toBeVisible().withTimeout(180000)
    const first = await frame('drawn-first')
    const second = await frame('drawn-second')
    if (second.y > first.y) {
      await waitFor(part('drawn-handle')).not.toExist().withTimeout(5000)
      expect(first.width).toBe(second.width)
    } else {
      await waitFor(part('drawn-more')).not.toExist().withTimeout(5000)
      await withSync(() => part('drawn-handle').tap())
      await waitFor(part('drawn-more')).toBeVisible().withTimeout(5000)
      await withSync(() => part('drawn-more').tap())
      expect((await frame('drawn-first')).width).toBeGreaterThan(first.width)
      await withSync(() => part('drawn-less').tap())
      await waitFor(part('state')).toHaveText('Files 50% · Resizes 2').withTimeout(5000)
      await part('drawn-handle').longPressAndDrag(
        300,
        0.5,
        0.5,
        part('drawn-second'),
        0.5,
        0.5,
        'slow',
        100
      )
      expect((await frame('drawn-first')).width).toBeGreaterThan(first.width)
      expect((await frame('drawn-second')).width).toBeGreaterThan(0)
    }
    const right = await frame('system-first')
    expect(right.x).toBeGreaterThan((await frame('system-second')).x)
    await waitFor(part('system-more')).not.toExist().withTimeout(5000)
    await withSync(() => part('system-handle').tap())
    await waitFor(part('system-more')).toBeVisible().withTimeout(5000)
    await withSync(() => part('system-more').tap())
    expect((await frame('system-first')).width).toBeGreaterThan(right.width)
    expect((await frame('system-second')).width).toBeGreaterThan(0)
  })
})
