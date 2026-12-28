import { describe, expect, test } from 'bun:test'

import {
  createStableReleaseOperations,
  mergeStableRelease,
  type StableReleaseOperations,
} from './release-github'

const targetSha = '1'.repeat(40)
const releaseSha = '2'.repeat(40)
const mergedSha = '3'.repeat(40)

function makePullRequest(overrides: Record<string, unknown> = {}) {
  return {
    number: 42,
    state: 'open' as const,
    merged_at: null,
    merge_commit_sha: null,
    head: {
      ref: `release-v2.7.8-${targetSha}`,
      sha: releaseSha,
    },
    ...overrides,
  }
}

function makeOperations(
  overrides: Partial<StableReleaseOperations> = {}
): StableReleaseOperations {
  return {
    verifyPreparedCommit: async () => {},
    findPullRequests: async () => [],
    getCurrentMainSha: async () => targetSha,
    ensureReleaseBranch: async () => {},
    createPullRequest: async () => makePullRequest(),
    proveBlock: async () => {},
    squashPullRequest: async () => {},
    getPullRequest: async () => makePullRequest(),
    verifyMergedCommit: async () => {},
    sleep: async () => {},
    ...overrides,
  }
}

describe('stable release pull request coordinator', () => {
  test('proves the release head, squash-merges the protected pull request, and returns the merged commit', async () => {
    const events: string[] = []
    let pullReads = 0

    const operations = makeOperations({
      verifyPreparedCommit: async () => {
        events.push('verified release commit')
      },
      ensureReleaseBranch: async (branch) => {
        events.push(`pushed ${branch}`)
      },
      createPullRequest: async () => {
        events.push('opened pull request')
        return makePullRequest()
      },
      proveBlock: async (head) => {
        events.push('proved ' + head)
      },
      squashPullRequest: async () => {
        events.push('squashed pull request')
      },
      getPullRequest: async () => {
        pullReads++
        if (pullReads === 1) return makePullRequest()
        return makePullRequest({
          state: 'closed',
          merged_at: '2026-08-24T00:30:00Z',
          merge_commit_sha: mergedSha,
        })
      },
      verifyMergedCommit: async (sha) => {
        events.push(`verified ${sha}`)
      },
    })

    await expect(mergeStableRelease('2.7.8', targetSha, operations)).resolves.toBe(
      mergedSha
    )
    expect(events).toEqual([
      'verified release commit',
      `pushed release-v2.7.8-${targetSha}`,
      'opened pull request',
      'proved ' + releaseSha,
      'squashed pull request',
      `verified ${mergedSha}`,
    ])
  })

  test('resumes from an already merged release without opening another pull request', async () => {
    const events: string[] = []
    const mergedPullRequest = makePullRequest({
      state: 'closed',
      merged_at: '2026-08-24T00:30:00Z',
      merge_commit_sha: mergedSha,
    })
    const operations = makeOperations({
      findPullRequests: async () => [mergedPullRequest],
      ensureReleaseBranch: async () => {
        events.push('pushed')
      },
      proveBlock: async () => {
        events.push('proved')
      },
      squashPullRequest: async () => {
        events.push('squashed')
      },
      verifyMergedCommit: async () => {
        events.push('verified merged commit')
      },
    })

    await expect(mergeStableRelease('2.7.8', targetSha, operations)).resolves.toBe(
      mergedSha
    )
    expect(events).toEqual(['verified merged commit'])
  })

  test('does not create a release branch after main advances', async () => {
    let releaseBranchCreated = false
    const operations = makeOperations({
      getCurrentMainSha: async () => '4'.repeat(40),
      ensureReleaseBranch: async () => {
        releaseBranchCreated = true
      },
    })

    await expect(mergeStableRelease('2.7.8', targetSha, operations)).rejects.toThrow(
      'main advanced'
    )
    expect(releaseBranchCreated).toBe(false)
  })

  test('does not squash-merge a release without a current block proof', async () => {
    let squashMerged = false
    const operations = makeOperations({
      findPullRequests: async () => [makePullRequest()],
      proveBlock: async () => {
        throw new Error('block proof unavailable')
      },
      squashPullRequest: async () => {
        squashMerged = true
      },
    })

    await expect(mergeStableRelease('2.7.8', targetSha, operations)).rejects.toThrow(
      'block proof unavailable'
    )
    expect(squashMerged).toBe(false)
  })

  test('requests the block proof for the exact PR head without dispatching a workflow', async () => {
    const calls: string[][] = []
    const ops = createStableReleaseOperations(
      'thestralui/ThestralUI',
      async (command, args) => {
        calls.push([command, ...args])
        return ''
      }
    )
    await ops.proveBlock(releaseSha)
    expect(calls).toEqual([['cie', 'prove', releaseSha, '--tier', 'block']])
  })

  test('rejects a malformed release head before invoking the proof tool', async () => {
    const ops = makeOperations({
      createPullRequest: async () => makePullRequest({ head: { sha: 'HEAD' } }),
      proveBlock: async () => {
        throw new Error('unexpected proof request')
      },
    })
    await expect(mergeStableRelease('2.7.8', targetSha, ops)).rejects.toThrow(
      'Invalid release PR head'
    )
  })

  test('rechecks main after block proof and leaves the attempt branch intact if it advanced', async () => {
    let mainReads = 0
    let squashMerged = false
    const operations = makeOperations({
      getCurrentMainSha: async () => {
        mainReads++
        return mainReads === 1 ? targetSha : '4'.repeat(40)
      },
      squashPullRequest: async () => {
        squashMerged = true
      },
    })

    await expect(mergeStableRelease('2.7.8', targetSha, operations)).rejects.toThrow(
      'main advanced'
    )
    expect(mainReads).toBe(2)
    expect(squashMerged).toBe(false)
  })

  test('invokes the protected-branch merge with an exact head and explicit squash', async () => {
    const commands: { command: string; args: string[] }[] = []
    const operations = createStableReleaseOperations(
      'roopism/thestralUI',
      async (command, args) => {
        commands.push({ command, args })
        return ''
      }
    )

    await operations.squashPullRequest(42, releaseSha)

    expect(commands).toEqual([
      {
        command: 'gh',
        args: [
          'pr',
          'merge',
          '42',
          '--repo',
          'roopism/thestralUI',
          '--squash',
          '--match-head-commit',
          releaseSha,
        ],
      },
    ])
  })

  test('rejects a pull request head that changes after block proof', async () => {
    let squashMerged = false
    const changedHeadSha = '5'.repeat(40)
    const operations = makeOperations({
      findPullRequests: async () => [makePullRequest()],
      getPullRequest: async () =>
        makePullRequest({
          head: {
            ref: `release-v2.7.8-${targetSha}`,
            sha: changedHeadSha,
          },
        }),
      squashPullRequest: async () => {
        squashMerged = true
      },
    })

    await expect(mergeStableRelease('2.7.8', targetSha, operations)).rejects.toThrow(
      `head changed from ${releaseSha} to ${changedHeadSha} after block proof`
    )
    expect(squashMerged).toBe(false)
  })
})
