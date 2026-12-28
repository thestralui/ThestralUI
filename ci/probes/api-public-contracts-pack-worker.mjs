import { execFile } from 'node:child_process'
import { mkdir, rename, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import pMap from 'p-map'

const execute = promisify(execFile)

async function run(command, args, failure) {
  try {
    await execute(command, args, { maxBuffer: Infinity })
  } catch (error) {
    if (typeof error.code !== 'number' && !error.signal) throw error
    throw Error(failure + ': ' + error.stderr)
  }
}

process.once('message', async ({ consumer, packages }) => {
  try {
    // Pack the complete candidate in one offline invocation using only directory specs.
    await run(
      'npm',
      [
        'pack',
        '--offline',
        '--silent',
        '--ignore-scripts',
        '--pack-destination',
        consumer,
        '--cache',
        join(consumer, '.npm'),
        ...packages.map((pkg) => './' + pkg.dir),
      ],
      'npm pack failed'
    )
    await pMap(
      packages,
      async (pkg, index) => {
        const stage = join(consumer, String(index))
        const archive = join(
          consumer,
          pkg.name.replace(/^@/, '').replace('/', '-') + '-' + pkg.version + '.tgz'
        )
        await mkdir(stage)
        await run(
          'tar',
          ['-xf', archive, '-C', stage],
          'Unpacking ' + pkg.name + ' failed'
        )
        await mkdir(resolve(pkg.packed, '..'), { recursive: true })
        await rename(join(stage, 'package'), pkg.packed)
        await rm(archive)
      },
      // Wait for every active extraction before the caller removes the temporary tree.
      { concurrency: 3, stopOnError: false }
    )
    process.send(true)
  } catch (error) {
    const failure = error instanceof AggregateError ? error.errors[0] : error
    process.send(failure.message)
  } finally {
    process.disconnect()
  }
})
