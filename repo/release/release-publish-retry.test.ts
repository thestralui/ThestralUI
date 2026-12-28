import { describe, expect, test } from 'bun:test'
import { isTransientRegistryError, retryTransientPublish } from './release-publish-retry'

describe('isTransientRegistryError', () => {
  test('recognizes registry rate limits and server failures', () => {
    expect(
      isTransientRegistryError(
        'npm error code E503 from https://npm.pkg.github.com/@thestralui%2ftooltip'
      )
    ).toBe(true)
    expect(
      isTransientRegistryError(
        'https://npm.pkg.github.com/@thestralui%2fcore returned 429'
      )
    ).toBe(true)
  })

  test('does not retry ordinary auth or publish failures', () => {
    expect(isTransientRegistryError('npm error code ENEEDAUTH')).toBe(false)
    expect(isTransientRegistryError('npm error code EPUBLISHCONFLICT')).toBe(false)
  })
})

describe('retryTransientPublish', () => {
  test('backs off transient registry failures and then succeeds', async () => {
    let publishes = 0
    const waits: number[] = []

    await retryTransientPublish({
      publish: async () => {
        publishes++
        if (publishes < 3) {
          throw new Error(
            'npm http fetch PUT 503 https://npm.pkg.github.com/@thestralui%2fcore'
          )
        }
      },
      isPublished: async () => false,
      sleep: async (ms) => {
        waits.push(ms)
      },
    })

    expect(publishes).toBe(3)
    expect(waits).toEqual([15_000, 30_000])
  })

  test('does not retry a real publish failure', async () => {
    let publishes = 0

    await expect(
      retryTransientPublish({
        publish: async () => {
          publishes++
          throw new Error('npm error code ENEEDAUTH')
        },
        isPublished: async () => false,
        sleep: async () => {},
      })
    ).rejects.toThrow('ENEEDAUTH')

    expect(publishes).toBe(1)
  })

  test('accepts a version the registry committed after npm exited', async () => {
    let publishes = 0

    await retryTransientPublish({
      publish: async () => {
        publishes++
        throw new Error('npm error code ECONNRESET')
      },
      isPublished: async () => true,
      sleep: async () => {},
    })

    expect(publishes).toBe(1)
  })
})
